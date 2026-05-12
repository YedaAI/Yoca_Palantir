import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { findSeedCase, isModelKeyAvailable } from "./redraft.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..");

describe("findSeedCase", () => {
  it("loads a seed case by id from sample-data/cases", () => {
    const seedCase = findSeedCase(repoRoot, "CASE-001");
    expect(seedCase.id).toBe("CASE-001");
    expect(seedCase.control_requirement_id).toBe("CTRL-HVA-001");
    expect(seedCase.evidence_documents.length).toBeGreaterThan(0);
  });

  it("throws with the missing id for an unknown case", () => {
    expect(() => findSeedCase(repoRoot, "CASE-NOPE")).toThrow(/CASE-NOPE/u);
  });
});

describe("isModelKeyAvailable", () => {
  it("returns false when ANTHROPIC_API_KEY is unset", () => {
    const previous = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    try {
      expect(isModelKeyAvailable()).toBe(false);
    } finally {
      if (previous !== undefined) {
        process.env.ANTHROPIC_API_KEY = previous;
      }
    }
  });

  it("returns true when ANTHROPIC_API_KEY is set", () => {
    const previous = process.env.ANTHROPIC_API_KEY;
    process.env.ANTHROPIC_API_KEY = "test-key";
    try {
      expect(isModelKeyAvailable()).toBe(true);
    } finally {
      if (previous === undefined) {
        delete process.env.ANTHROPIC_API_KEY;
      } else {
        process.env.ANTHROPIC_API_KEY = previous;
      }
    }
  });
});
