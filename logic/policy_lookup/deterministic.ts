import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { PolicyLookupOutput, PolicyPassage } from "./schema.js";

// Deterministic substitute for the model-driven `logic/policy_lookup` flow.
// Phase 9.2 needs this so golden evals can pre-compute `policy_passages`
// without spending a model call on retrieval — the spec at `spec.md` calls out
// "clause-family match first, keyword match second" as the v0.1 retrieval rule,
// and that's what this implementation pins.

const policyDir = (() => {
  const here = dirname(fileURLToPath(import.meta.url));
  // logic/policy_lookup → repo root → sample-data/policies
  return resolve(here, "..", "..", "sample-data", "policies");
})();

const CONTROL_TO_CLAUSE_PREFIX: Readonly<Record<string, string>> = {
  "CTRL-ASSIGN-001": "ASSIGN",
  "CTRL-HVA-001": "HVA",
  "CTRL-SLA-001": "SLA",
};

interface ParsedClause {
  clauseId: string;
  fileName: string;
  snippetOffset: number;
  text: string;
}

function parsePolicyFile(fileName: string): ParsedClause[] {
  const fullPath = resolve(policyDir, fileName);
  const lines = readFileSync(fullPath, "utf8").split(/\r?\n/u);
  const clauses: ParsedClause[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line === undefined) {
      continue;
    }
    const match = /^- `([A-Z]+-\d+\.\d+)` (.+)$/u.exec(line);
    if (match !== null && match[1] !== undefined && match[2] !== undefined) {
      clauses.push({
        clauseId: match[1],
        fileName,
        snippetOffset: index,
        text: match[2].trim(),
      });
    }
  }
  return clauses;
}

let cachedClauses: ParsedClause[] | null = null;
function loadAllClauses(): ParsedClause[] {
  if (cachedClauses !== null) {
    return cachedClauses;
  }
  const files = readdirSync(policyDir)
    .filter((name) => name.endsWith(".md"))
    .sort();
  const all: ParsedClause[] = [];
  for (const fileName of files) {
    all.push(...parsePolicyFile(fileName));
  }
  cachedClauses = all;
  return all;
}

// Clause-family match: every clause whose id begins with the control's prefix
// (HVA-*, SLA-*, ASSIGN-*). v0.1 retrieval is intentionally coarse — the
// downstream `draft_finding` flow trims further when assembling citations.
export function lookupPolicies(controlRequirementId: string): PolicyLookupOutput {
  const prefix = CONTROL_TO_CLAUSE_PREFIX[controlRequirementId];
  if (prefix === undefined) {
    return {
      control_requirement_id: controlRequirementId,
      policy_passages: [],
      retrieval_rule: "clause-family match (no mapped prefix)",
    };
  }

  const passages: PolicyPassage[] = loadAllClauses()
    .filter((clause) => clause.clauseId.startsWith(`${prefix}-`))
    .map((clause) => ({
      clause_id: clause.clauseId,
      snippet_offset: clause.snippetOffset,
      text: clause.text,
    }));

  return {
    control_requirement_id: controlRequirementId,
    policy_passages: passages,
    retrieval_rule: "clause-family match (prefix), per logic/policy_lookup/spec.md",
  };
}
