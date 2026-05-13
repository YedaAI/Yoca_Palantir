import { describe, expect, it } from "vitest";

import { validateDraftFindingOutput } from "./draft_finding/schema.js";
import {
  MissingApiKeyError,
  extractJson,
  loadPrompt,
  runFlow,
  splitPrompt,
  substituteSlots,
  type AnthropicClient,
  type AnthropicMessageResponse,
} from "./run-flow.js";

function stubClient(responses: readonly string[]): AnthropicClient {
  let call = 0;
  return {
    messages: {
      create: () => {
        const text = responses[call] ?? "";
        call += 1;
        const response: AnthropicMessageResponse = {
          content: [{ text, type: "text" }],
        };
        return Promise.resolve(response);
      },
    },
  };
}

describe("substituteSlots", () => {
  it("replaces simple {{slot}} tokens", () => {
    expect(substituteSlots("hello {{name}}", { name: "Yoca" })).toBe("hello Yoca");
  });

  it("pretty-prints non-string values as JSON", () => {
    const rendered = substituteSlots("Case:\n{{case}}", { case: { id: "CASE-001" } });
    expect(rendered).toContain('"id": "CASE-001"');
  });

  it("throws when a slot is missing", () => {
    expect(() => substituteSlots("hi {{name}}", {})).toThrow(/Unfilled slot: name/u);
  });
});

describe("splitPrompt", () => {
  it("separates System and User sections", () => {
    const text = ["## System", "you are Yoca", "", "## User", "{{slot}}"].join("\n");
    const { system, user } = splitPrompt(text);
    expect(system).toBe("you are Yoca");
    expect(user).toBe("{{slot}}");
  });

  it("rejects prompts missing the User section", () => {
    expect(() => splitPrompt("## System\nfoo")).toThrow(/'## System' and '## User'/u);
  });
});

describe("extractJson", () => {
  it("parses a fenced ```json``` block", () => {
    const value = extractJson('Sure thing!\n```json\n{"a":1}\n```\nlater.');
    expect(value).toEqual({ a: 1 });
  });

  it("parses a bare {...} block with strings containing braces", () => {
    const value = extractJson('Answer: {"caption":"He said {hi}"} done.');
    expect(value).toEqual({ caption: "He said {hi}" });
  });

  it("throws on no JSON object", () => {
    expect(() => extractJson("no json here")).toThrow(/No JSON object/u);
  });

  it("throws on unterminated JSON", () => {
    expect(() => extractJson('text {"a":1')).toThrow(/Unterminated/u);
  });
});

describe("loadPrompt", () => {
  it("loads the draft_finding prompt without error", () => {
    const text = loadPrompt("draft_finding");
    expect(text).toContain("## System");
    expect(text).toContain("## User");
    expect(text).toContain("{{case}}");
  });
});

describe("runFlow", () => {
  const baseSlots = {
    case: { id: "CASE-001" },
    evidence_documents: [],
    policy_lookup_result: {
      control_requirement_id: "CTRL-HVA-001",
      policy_passages: [],
      retrieval_rule: "clause-id",
    },
  };

  it("rejects without ANTHROPIC_API_KEY when no client is injected", async () => {
    const previous = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    try {
      await expect(
        runFlow({
          flow: "draft_finding",
          slots: baseSlots,
          validate: validateDraftFindingOutput,
        }),
      ).rejects.toBeInstanceOf(MissingApiKeyError);
    } finally {
      if (previous !== undefined) {
        process.env.ANTHROPIC_API_KEY = previous;
      }
    }
  });

  it("returns the validated payload on first-try success", async () => {
    const payload = {
      case_id: "CASE-001",
      citations: ["EVID-001"],
      claim: "Renewal commitment is fully supported.",
      confidence: "supported",
      conflicts: [],
      missing_evidence: [],
    };
    const client = stubClient(["```json\n" + JSON.stringify(payload) + "\n```"]);
    const result = await runFlow({
      client,
      flow: "draft_finding",
      slots: baseSlots,
      validate: validateDraftFindingOutput,
    });
    expect(result.case_id).toBe("CASE-001");
    expect(result.confidence).toBe("supported");
  });

  it("retries once when the first response fails validation", async () => {
    const broken =
      '{"case_id":"CASE-001","citations":[],"claim":"x","confidence":"supported","conflicts":[],"missing_evidence":[]}';
    const fixed = {
      case_id: "CASE-001",
      citations: [],
      claim: "",
      confidence: "insufficient evidence",
      conflicts: [],
      missing_evidence: ["signed_contract"],
    };
    const client = stubClient([broken, JSON.stringify(fixed)]);
    const result = await runFlow({
      client,
      flow: "draft_finding",
      slots: baseSlots,
      validate: validateDraftFindingOutput,
    });
    expect(result.confidence).toBe("insufficient evidence");
  });

  it("throws after a failed retry", async () => {
    const broken =
      '{"case_id":"CASE-001","citations":[],"claim":"x","confidence":"supported","conflicts":[],"missing_evidence":[]}';
    const client = stubClient([broken, broken]);
    await expect(
      runFlow({
        client,
        flow: "draft_finding",
        slots: baseSlots,
        validate: validateDraftFindingOutput,
      }),
    ).rejects.toThrow(/validation failed after retry/u);
  });
});
