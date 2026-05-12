# Ontology Permissions

Role-to-action matrix for v0.1. This file is the operational form of the analyst / reviewer / admin split — every action in `actions.md` has a role assigned below.

Role enforcement lives at the ontology layer, not the app layer. The reviewer UI may hide or disable controls, but any request with the wrong role must still be rejected by the ontology action boundary.

## Roles

- `analyst` — opens cases, uploads evidence, drafts findings, and requests missing artifacts.
- `reviewer` — superset of analyst; approves or rejects findings, creates remediation tasks, and publishes attestations.
- `admin` — manages control definitions, role mappings, and policy-library updates. Not exercised in the public demo flow.

## Action matrix

| Action                  | Minimum role | Rationale                                                                        |
| ----------------------- | ------------ | -------------------------------------------------------------------------------- |
| `RequestEvidence`       | `analyst`    | Analysts are expected to chase missing artifacts during case prep.               |
| `ApproveFinding`        | `reviewer`   | Approval changes the audit state and unlocks publish.                            |
| `RejectFinding`         | `reviewer`   | Rejection is an audit-bearing decision, not a draft edit.                        |
| `CreateRemediationTask` | `reviewer`   | Remediation should only be opened after a reviewer confirms the conflict or gap. |
| `PublishAttestation`    | `reviewer`   | Publishing is the terminal governed action in the public workflow.               |

No orphan actions: every action in [`ontology/actions.md`](./actions.md) appears exactly once above.

## Read scope

Read-only operations are intentionally ungated in v0.1:

- opening a case
- viewing evidence
- reviewing citations
- asking Yoca to re-summarize a finding

The role check starts when a human tries to record a governed decision or publish an attestation.

## Admin scope

`admin` is not required for the day-to-day reviewer flow, but the role exists for:

- maintaining `ControlRequirement` definitions
- updating the public policy library
- managing environment-level permission mappings

That separation keeps the demo aligned with the commercial deployment shape without turning the public repo into an admin product.
