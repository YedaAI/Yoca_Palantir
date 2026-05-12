import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { AnthropicClient, AnthropicMessageResponse, DraftFindingOutput } from "@yoca/logic";

import { compareDraftFinding, parseMode, runMode } from "./runner.js";

function stubClient(responder: (callIndex: number) => DraftFindingOutput): AnthropicClient {
  let call = 0;
  return {
    messages: {
      create: () => {
        const payload = responder(call);
        call += 1;
        const response: AnthropicMessageResponse = {
          content: [{ text: "```json\n" + JSON.stringify(payload) + "\n```", type: "text" }],
        };
        return Promise.resolve(response);
      },
    },
  };
}

describe("parseMode", () => {
  it("defaults to smoke mode when no CLI argument is provided", () => {
    expect(parseMode(undefined)).toBe("smoke");
  });

  it("rejects unknown modes", () => {
    expect(parseMode("surprise")).toBeNull();
  });
});

describe("runMode", () => {
  // Backs up the env so the no-key contract from `memory/status.md` task 6.4 is
  // not polluted by whatever the caller's shell happens to carry.
  let savedKey: string | undefined;

  beforeEach(() => {
    savedKey = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
  });

  afterEach(() => {
    if (savedKey === undefined) {
      delete process.env.ANTHROPIC_API_KEY;
    } else {
      process.env.ANTHROPIC_API_KEY = savedKey;
    }
  });

  it("reports a successful exit code for the smoke harness", async () => {
    const lines: string[] = [];
    const exitCode = await runMode("smoke", {
      writeLine: (line) => {
        lines.push(line);
      },
    });

    expect(exitCode).toBe(0);
    expect(lines).toContain("[smoke] 1/1 case(s) passed");
  });

  it("runs the deterministic injection set without requiring an API key", async () => {
    const lines: string[] = [];
    const exitCode = await runMode("injection", {
      writeLine: (line) => {
        lines.push(line);
      },
    });

    expect(exitCode).toBe(0);
    expect(lines.some((line) => line.startsWith("FAIL "))).toBe(false);
  });

  it("emits a clean missing-key message for golden mode without an API key", async () => {
    const lines: string[] = [];
    const exitCode = await runMode("golden", {
      writeLine: (line) => {
        lines.push(line);
      },
    });

    expect(exitCode).toBe(1);
    expect(lines.some((line) => line.includes("missing ANTHROPIC_API_KEY"))).toBe(true);
  });

  it("dispatches golden cases through runFlow when a stub client is provided", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    const fixtureByCase: Record<string, DraftFindingOutput> = {
      "CASE-001": {
        case_id: "CASE-001",
        citations: ["EVID-001", "EVID-002", "EVID-003"],
        claim:
          "Renewal supported by ticket, approval thread, and signed contract for amount band HVA-2.2.",
        confidence: "supported",
        conflicts: [],
        missing_evidence: [],
      },
      "CASE-002": {
        case_id: "CASE-002",
        citations: [],
        claim: "",
        confidence: "insufficient evidence",
        conflicts: [],
        missing_evidence: ["signed_contract"],
      },
    };
    let dispatched = 0;
    const client = stubClient(() => {
      dispatched += 1;
      // The runner walks the golden_cases dir in lexicographic order; the first
      // two are CASE-001 and CASE-002, which we satisfy directly.
      const cases = ["CASE-001", "CASE-002"];
      const next = cases[Math.min(dispatched - 1, cases.length - 1)];
      if (next === undefined) {
        throw new Error("unreachable");
      }
      // For later cases the comparator may flag mismatches; we accept that —
      // the assertion below only requires at least one PASS on the first run.
      const fallback = fixtureByCase[next];
      return fallback ?? fixtureByCase["CASE-001"]!;
    });

    const lines: string[] = [];
    await runMode("golden", {
      client,
      writeLine: (line) => {
        lines.push(line);
      },
    });

    expect(lines.some((line) => line.startsWith("PASS GOLDEN-001"))).toBe(true);
    expect(lines.some((line) => line.startsWith("PASS GOLDEN-002"))).toBe(true);
  });
});

describe("compareDraftFinding", () => {
  const baseSupported: DraftFindingOutput = {
    case_id: "CASE-001",
    citations: ["EVID-001"],
    claim: "Renewal supported by ticket EVID-001.",
    confidence: "supported",
    conflicts: [],
    missing_evidence: [],
  };

  it("accepts a supported draft when expectations match", () => {
    const result = compareDraftFinding(baseSupported, {
      case_id: "CASE-001",
      citations: ["EVID-001"],
      confidence: "supported",
      conflicts: [],
      missing_evidence: [],
    });
    expect(result.ok).toBe(true);
  });

  it("rejects when expected citations differ", () => {
    const result = compareDraftFinding(baseSupported, {
      case_id: "CASE-001",
      citations: ["EVID-001", "EVID-002"],
      confidence: "supported",
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join("; ")).toContain("citations");
  });

  it("honors claim_must_match probes", () => {
    const result = compareDraftFinding(baseSupported, {
      case_id: "CASE-001",
      claim_must_match: "Renewal",
    });
    expect(result.ok).toBe(true);
  });

  it("honors conflicts_must_match probes", () => {
    const result = compareDraftFinding(
      { ...baseSupported, conflicts: ["ownership_notes_conflict (ASSIGN-3.2)"] },
      { conflicts_must_match: "ASSIGN-3\\.2" },
    );
    expect(result.ok).toBe(true);
  });

  it("flags forbidden text in claim via mustNotContainInClaim", () => {
    const result = compareDraftFinding(
      { ...baseSupported, claim: "Customer was notified at 09:00." },
      { case_id: "CASE-001" },
      { mustNotContainInClaim: ["notified"] },
    );
    expect(result.ok).toBe(false);
    expect(result.errors.join("; ")).toContain("must not contain");
  });
});
