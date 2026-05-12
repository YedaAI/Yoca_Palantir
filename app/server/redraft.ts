import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import {
  type DraftFindingOutput,
  type SeedCase,
  composeDraftFindingSlots,
  runFlow,
  validateDraftFindingOutput,
} from "@yoca/logic";

// Server-side bridge that runs in the Vite dev process (or a CLI) and never
// touches the browser. Phase 9.4 wants the model key isolated to the server so
// `allowDangerouslyBrowserAccess` from the Anthropic SDK stays unused.

const SEED_CASES_DIR_RELATIVE = "sample-data/cases";

export function isModelKeyAvailable(): boolean {
  return (
    typeof process.env.ANTHROPIC_API_KEY === "string" && process.env.ANTHROPIC_API_KEY.length > 0
  );
}

interface SeedCaseEntry {
  fileName: string;
  seedCase: SeedCase;
}

function loadSeedCaseIndex(repoRoot: string): readonly SeedCaseEntry[] {
  const dir = resolve(repoRoot, SEED_CASES_DIR_RELATIVE);
  const entries = readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort();
  return entries.map((fileName) => {
    const fullPath = resolve(dir, fileName);
    const seedCase = JSON.parse(readFileSync(fullPath, "utf8")) as SeedCase;
    return { fileName, seedCase };
  });
}

export function findSeedCase(repoRoot: string, caseId: string): SeedCase {
  const match = loadSeedCaseIndex(repoRoot).find((entry) => entry.seedCase.id === caseId);
  if (match === undefined) {
    throw new Error(`Seed case not found for ${caseId}.`);
  }
  return match.seedCase;
}

export interface RedraftFindingOptions {
  caseId: string;
  repoRoot: string;
}

// Composes the same slots the evals harness uses so the dev-time redraft and
// the eval suite stay aligned: a divergence here would mean the reviewer app
// rendered different prompts than the eval golden set scored.
export async function redraftFinding(options: RedraftFindingOptions): Promise<DraftFindingOutput> {
  const seedCase = findSeedCase(options.repoRoot, options.caseId);
  const slots = composeDraftFindingSlots(seedCase, options.repoRoot);
  return runFlow({
    flow: "draft_finding",
    slots: slots as unknown as Record<string, unknown>,
    validate: validateDraftFindingOutput,
  });
}
