# `policy_lookup` — spec

`memory/status.md` task `3.2`. AIP Logic flow that retrieves policy passages relevant to one `ControlRequirement` and one evidence-backed compliance case.

## Inputs

| Name                  | Source                      | Notes                                                     |
| --------------------- | --------------------------- | --------------------------------------------------------- |
| `control_requirement` | `ControlRequirement` row    | Provides `id`, `policy_clause`, and `required_artifacts`. |
| `case_summary`        | `ComplianceCase` context    | Used only for keyword expansion against the policy text.  |
| `policy_library`      | `sample-data/policies/*.md` | Public synthetic policy corpus.                           |

## Output

Conforms to `schema.ts` (`PolicyLookupOutput`):

- `control_requirement_id`
- `retrieval_rule`
- `policy_passages`

Each `policy_passage` includes:

- `clause_id`
- `text`
- `snippet_offset`

## Retrieval rule

v0.1 retrieval is deterministic and intentionally simple:

1. First match by explicit clause family in `control_requirement.policy_clause`.
2. Then include clause lines whose text contains case-summary keywords.
3. Return passages in clause-order as they appear in the markdown file.

This is not embeddings-based retrieval. The repo is deliberately using a clause-id + keyword match so the retrieval cutoff is inspectable and reproducible.

## Allowed function calls

None. The retrieval rule is documented here and implemented by the local shim or Foundry-side Logic configuration.

## Failure handling

- If no passage matches, return `policy_passages: []` and preserve the retrieval rule used.
- Downstream flows must treat an empty set as a retrieval miss, not as permission to invent policy.

## Pattern map

- Deterministic RAG cutoff
- Citation-first drafting support
- Hallucination guard via explicit empty-result handling
