import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { parseEvidenceFile, type SourceType } from "@yoca/functions";

import { lookupPolicies } from "../policy_lookup/deterministic.js";
import type { PolicyLookupOutput } from "../policy_lookup/schema.js";

// Shared seed-case shape used by both the evals harness and the dev-server
// redraft bridge. Keeps the file shape of `sample-data/cases/*.json` honest at
// the type level — duplicate definitions would drift over time.
export interface SeedEvidenceDoc {
  artifact_type: string;
  file_path: string;
  id: string;
  source_ref: string;
  source_type: SourceType;
  uploaded_at: string;
}

export interface SeedCase {
  business_event_refs?: readonly string[];
  control_requirement_id: string;
  evidence_documents: readonly SeedEvidenceDoc[];
  id: string;
  required_artifacts: readonly string[];
  summary?: string;
}

export interface DraftFindingEvidence {
  artifact_type: string;
  extracted_facts: Record<string, unknown>;
  id: string;
  source_ref: string;
  source_type: SourceType;
}

export interface DraftFindingSlots {
  case: {
    control_requirement_id: string;
    id: string;
    required_artifacts: readonly string[];
  };
  evidence_documents: readonly DraftFindingEvidence[];
  policy_lookup_result: PolicyLookupOutput;
}

// Resolves every evidence document under `seedCase.evidence_documents` to its
// deterministic extracted facts and pairs the result with the clause family
// from `logic/policy_lookup/deterministic.ts`. `repoRoot` lets the caller pin
// the file root (e.g. evals workspace points at the repo root, dev-server
// middleware points at process.cwd()).
export function composeDraftFindingSlots(seedCase: SeedCase, repoRoot: string): DraftFindingSlots {
  const evidence: DraftFindingEvidence[] = seedCase.evidence_documents.map((doc) => {
    const parsed = parseEvidenceFile(resolve(repoRoot, doc.file_path), doc.source_type);
    return {
      artifact_type: doc.artifact_type,
      extracted_facts: parsed.extractedFacts,
      id: doc.id,
      source_ref: doc.source_ref,
      source_type: doc.source_type,
    };
  });

  return {
    case: {
      control_requirement_id: seedCase.control_requirement_id,
      id: seedCase.id,
      required_artifacts: seedCase.required_artifacts,
    },
    evidence_documents: evidence,
    policy_lookup_result: lookupPolicies(seedCase.control_requirement_id),
  };
}

// Loader helper for callers that want to drive the composer from a known
// case-file path. Kept here so both the evals runner and the dev-server bridge
// share the JSON parse step.
export function loadSeedCaseFromFile(filePath: string): SeedCase {
  return JSON.parse(readFileSync(filePath, "utf8")) as SeedCase;
}
