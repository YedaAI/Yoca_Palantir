# Missing Evidence Alerts

Automate sketch for the public repo.

## Trigger

- watch `Finding` rows where `missing_evidence` is non-empty
- fire when the same finding has stayed incomplete for more than 24 hours
- suppress repeat alerts for the same finding for the next 24 hours

## Audience

- primary recipient: the assigned analyst or reviewer on the parent `ComplianceCase`
- secondary recipient: the compliance-ops queue mailbox if no analyst mapping exists

## Payload

- `case_id`
- `finding_id`
- `control_requirement_id`
- `missing_evidence`
- `reviewer`
- direct link to the case detail screen in the reviewer app

## Message shape

Subject:

`Yoca: missing evidence still blocking {{case_id}}`

Body:

1. identify the control and case
2. list each missing artifact by name
3. state how long the finding has been incomplete
4. include the reviewer-app link and the due date for the oldest open evidence request, if one exists

## Guardrails

- do not send if an `Attestation` already exists for the case
- do not send if the case is already in `rejected` state
- include only artifact names and case ids, not raw evidence contents
