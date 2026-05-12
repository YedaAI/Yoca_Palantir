# `draft_finding` — spec

`memory/status.md` task `3.3`. The central Yoca flow: takes one case, the extracted evidence, and the retrieved policy passages, then drafts a typed `Finding`.

## Inputs

| Name                   | Source               | Notes                                                                 |
| ---------------------- | -------------------- | --------------------------------------------------------------------- |
| `case`                 | `ComplianceCase` row | Supplies the governing `control_requirement_id` and reviewer context. |
| `evidence_documents`   | `EvidenceDocument[]` | Each carries deterministic `extracted_facts`.                         |
| `policy_lookup_result` | `PolicyLookupOutput` | Already validated against `logic/policy_lookup/schema.ts`.            |

## Output

Conforms to `schema.ts` (`DraftFindingOutput`):

- `case_id`
- `claim`
- `citations`
- `missing_evidence`
- `conflicts`
- `confidence`

The schema contract is deliberate:

- when `claim` is present, `citations` must be non-empty
- when evidence is insufficient, `confidence = "insufficient evidence"` and `citations = []`

## Orchestrator behavior

1. Run `document_extract` across the evidence set if deterministic extraction has not already populated `extracted_facts`.
2. Run `policy_lookup` against the case's control requirement.
3. Compare `required_artifacts` against the evidence set before drafting so missing evidence is known up front.
4. Draft the typed `Finding` using the extracted facts and retrieved clauses only.
5. Surface contradictions in `conflicts` instead of flattening them into the claim.

## Worker flows

- `workers/document_extract.md`
- `workers/policy_lookup.md`

The workers are read-only and feed the final assembly step. This flow does not write to the ontology directly.

## Allowed function calls

- `functions/extraction/resolve.ts`
- `functions/rules/check.ts` for read-only preflight validation
- `logic/document_extract`
- `logic/policy_lookup`

## Failure handling

- Empty policy lookup result forces `confidence = "insufficient evidence"` unless the case already carries enough explicit clause ids in evidence.
- Failed extraction on one artifact should surface as missing evidence, not as invented facts.
- Any draft with no citations is invalid and must be retried or rejected.

## Pattern map

- Orchestrator-workers
- Citation threading
- Hallucination guard
- Missing-evidence-first drafting
