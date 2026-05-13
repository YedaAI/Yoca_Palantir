# Ontology Actions

The five writeback actions Yoca is allowed to invoke. Backbone rules:

- Every action takes a typed payload.
- Every state-changing action references a `ReviewerDecision`.
- Every action routes through a deterministic rule check in `functions/rules/`.
- Every action emits an audit row separate from the `ReviewerDecision`.

LLM output never names these actions directly. `logic/` drafts a `Finding`; the reviewer app turns an approved human decision into one of the actions below.

## Common payload fields

| Field          | Type   | Description                                       |
| -------------- | ------ | ------------------------------------------------- |
| `case_id`      | string | Target `ComplianceCase.id`.                       |
| `requested_by` | string | Analyst or reviewer handle initiating the action. |

## Action: `RequestEvidence`

Requests a missing artifact before the case can move forward.

**Typed payload**

| Field           | Type      | Description                                          |
| --------------- | --------- | ---------------------------------------------------- |
| `artifact_type` | string    | Required artifact being requested.                   |
| `reason`        | string    | Plain-language explanation shown in the audit trail. |
| `due_by`        | timestamp | Deadline for the follow-up request.                  |

**Rule route**

`functions/rules/check.requestEvidence(payload)` confirms the artifact type is one of the target control's `required_artifacts`.

**Audit row**

Writes a `RequestEvidence` event with `case_id`, `artifact_type`, `requested_by`, `due_by`, and `reason`.

## Action: `ApproveFinding`

Records reviewer approval for a finding.

**Typed payload**

| Field                  | Type   | Description                                |
| ---------------------- | ------ | ------------------------------------------ |
| `finding_id`           | string | Target `Finding.id`.                       |
| `reviewer_decision_id` | string | FK to the approving `ReviewerDecision.id`. |

**Rule route**

`functions/rules/check.approveFinding(payload)` confirms the referenced `ReviewerDecision` exists and has `decision = approved`.

**Audit row**

Writes an `ApproveFinding` event with `finding_id`, `reviewer_decision_id`, `requested_by`, and `applied_at`.

## Action: `RejectFinding`

Records reviewer rejection for a finding.

**Typed payload**

| Field                  | Type   | Description                                                    |
| ---------------------- | ------ | -------------------------------------------------------------- |
| `finding_id`           | string | Target `Finding.id`.                                           |
| `reviewer_decision_id` | string | FK to the rejecting `ReviewerDecision.id`.                     |
| `reason`               | string | Human-readable rejection reason surfaced in the audit history. |

**Rule route**

`functions/rules/check.rejectFinding(payload)` confirms the referenced `ReviewerDecision` exists and has `decision = rejected`.

**Audit row**

Writes a `RejectFinding` event with `finding_id`, `reviewer_decision_id`, `requested_by`, and `reason`.

## Action: `CreateRemediationTask`

Creates a follow-up task when conflicts or control failures require manual remediation.

**Typed payload**

| Field                  | Type   | Description                                             |
| ---------------------- | ------ | ------------------------------------------------------- |
| `finding_id`           | string | Target `Finding.id`.                                    |
| `reviewer_decision_id` | string | FK to the reviewer decision that triggered remediation. |
| `owner`                | string | Assigned remediation owner.                             |
| `task_summary`         | string | One-line description of the remediation work.           |

**Rule route**

`functions/rules/check.createRemediationTask(payload, finding)` requires `Finding.conflicts` to be non-empty before the task is allowed.

**Audit row**

Writes a `CreateRemediationTask` event with `finding_id`, `owner`, `task_summary`, `reviewer_decision_id`, and `applied_at`.

## Action: `PublishAttestation`

Publishes the final signed attestation after reviewer approval.

**Typed payload**

| Field                  | Type     | Description                                    |
| ---------------------- | -------- | ---------------------------------------------- |
| `reviewer_decision_id` | string   | FK to the approving `ReviewerDecision.id`.     |
| `finding_ids`          | string[] | Approved findings included in the attestation. |
| `signed_by`            | string   | Reviewer signing the attestation.              |

**Rule route**

`functions/rules/check.publishAttestation(payload, findings)` blocks publication when any referenced `Finding.missing_evidence` entry remains non-empty.

**Audit row**

Writes a `PublishAttestation` event with `case_id`, `finding_ids`, `reviewer_decision_id`, `signed_by`, and `published_at`.
