# `summarize_for_reviewer` — spec

`memory/status.md` task `3.4`. Citation-first reviewer summary that compresses a drafted `Finding` into a short pane-friendly explanation.

## Inputs

| Name              | Source               | Notes                                                                             |
| ----------------- | -------------------- | --------------------------------------------------------------------------------- |
| `finding`         | `Finding` row        | Supplies `claim`, `citations`, `missing_evidence`, `conflicts`, and `confidence`. |
| `evidence_lookup` | `EvidenceDocument[]` | Used only to expand citation ids into recognizable labels.                        |

## Output

Conforms to `schema.ts` (`SummarizeForReviewerOutput`):

- `finding_id`
- `summary_sentences`
- `summary_word_count`

Every sentence must carry at least one citation marker such as `[EVID-001]`.

## Behavior

1. Summarize the finding in at most 120 words total.
2. Mention missing evidence or conflicts before any soft reassurance.
3. Preserve citation ids inline so the reviewer can click through to raw artifacts.
4. Avoid policy restatement unless it directly explains the reviewer's next step.

## Allowed function calls

None. This flow is pure summarization over already-typed inputs.

## Failure handling

- If a sentence cannot be grounded in a citation id, omit it.
- If no cited sentence can be produced, the pane should show "summary unavailable" rather than uncited prose.

## Pattern map

- Citation-first summarization
- Reviewer-facing compression
- Schema-enforced inline citation markers
