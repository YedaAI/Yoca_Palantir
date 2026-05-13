# Overdue Reviews

Automate sketch for the public repo.

## Trigger

- watch `ComplianceCase` rows in `open`, `in_review`, or `approved`
- fire when `opened_at` is more than 72 hours old
- require that no `Attestation` exists for the case

## Audience

- primary recipient: the assigned reviewer
- escalation recipient: the reviewer's manager or fallback compliance lead alias

## Payload

- `case_id`
- `control_requirement_id`
- `reviewer`
- `opened_at`
- current `Finding.confidence`
- current `Finding.missing_evidence`
- count of prior `ReviewerDecision` rows

## Message shape

Subject:

`Yoca: overdue reviewer action for {{case_id}}`

Body:

1. state how old the case is
2. summarize whether the blocker is missing evidence, unresolved conflicts, or no recorded reviewer action
3. link directly to the reviewer-app case detail page
4. recommend the next action: request evidence, reject, remediate, or publish

## Guardrails

- do not send if the case is already `published`
- collapse duplicate alerts to one per 24-hour period
- include case metadata and draft-finding summaries only; never include raw evidence bodies
