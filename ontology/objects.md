# Ontology Objects

Authoritative spec for the six core objects in the Yoca ontology. This file names the fields, types, and link cardinalities the public repo builds against.

## Conventions

- Identifiers are opaque strings.
- Calendar dates use `YYYY-MM-DD`; timestamps use ISO-8601 with a `Z` suffix.
- Array fields are always present. Empty means `[]`, not omitted or `null`.
- `source_ref` points to the originating artifact or business-system key, not an ontology row.

## Object: `ComplianceCase`

Case opened against one control requirement and one or more business events.

| Field                    | Type                                                          | Description                                              |
| ------------------------ | ------------------------------------------------------------- | -------------------------------------------------------- |
| `id`                     | string                                                        | Stable case identifier.                                  |
| `control_requirement_id` | string                                                        | FK to `ControlRequirement.id`.                           |
| `business_event_refs`    | string[]                                                      | Source-system keys or PO refs that triggered the review. |
| `opened_at`              | timestamp                                                     | When the review case was opened.                         |
| `state`                  | enum `open \| in_review \| approved \| rejected \| published` | Current reviewer workflow state.                         |
| `reviewer`               | string                                                        | Assigned reviewer handle.                                |

**Links**

- `ControlRequirement` `1` → `*` `ComplianceCase`
- `ComplianceCase` `1` → `*` `EvidenceDocument`
- `ComplianceCase` `1` → `*` `Finding`
- `ComplianceCase` `1` → `0..1` `Attestation`

## Object: `ControlRequirement`

Policy-backed requirement the reviewer is checking.

| Field                | Type     | Description                                                       |
| -------------------- | -------- | ----------------------------------------------------------------- |
| `id`                 | string   | Stable control identifier, for example `CTRL-HVA-001`.            |
| `policy_clause`      | string   | Canonical clause reference or clause family, such as `HVA-2.x`.   |
| `description`        | string   | Plain-language description of the requirement.                    |
| `required_artifacts` | string[] | Artifact types that must be present for a complete evidence pack. |

**Links**

- `ControlRequirement` `1` → `*` `ComplianceCase`

## Object: `EvidenceDocument`

Evidence artifact attached to a compliance case.

| Field             | Type                               | Description                                             |
| ----------------- | ---------------------------------- | ------------------------------------------------------- |
| `id`              | string                             | Stable evidence-document identifier.                    |
| `case_id`         | string                             | FK to `ComplianceCase.id`.                              |
| `source_type`     | enum `ticket \| email \| pdf-stub` | Parser route for the artifact.                          |
| `source_ref`      | string                             | Upstream ticket id, message id, or document id.         |
| `uploaded_at`     | timestamp                          | When the artifact was attached to the case.             |
| `extracted_facts` | record<string, unknown>            | Structured extraction output derived from the artifact. |

**Links**

- `EvidenceDocument` `*` → `1` `ComplianceCase`

## Object: `Finding`

Typed reviewer-facing draft generated from policy plus evidence.

| Field              | Type                                               | Description                                                              |
| ------------------ | -------------------------------------------------- | ------------------------------------------------------------------------ |
| `id`               | string                                             | Stable finding identifier.                                               |
| `case_id`          | string                                             | FK to `ComplianceCase.id`.                                               |
| `claim`            | string                                             | Drafted statement about whether the control requirement is satisfied.    |
| `citations`        | string[]                                           | `EvidenceDocument.id` values that support the claim.                     |
| `missing_evidence` | string[]                                           | Required artifacts that were not found or were unusable.                 |
| `conflicts`        | string[]                                           | Contradictions surfaced across cited artifacts or policy interpretation. |
| `confidence`       | enum `supported \| mixed \| insufficient evidence` | Reviewer-facing confidence classification.                               |

**Links**

- `Finding` `*` → `1` `ComplianceCase`
- `Finding` `1` → `0..1` `ReviewerDecision`

## Object: `ReviewerDecision`

Audit row written for every reviewer action against a finding.

| Field        | Type                        | Description                             |
| ------------ | --------------------------- | --------------------------------------- |
| `id`         | string                      | Stable decision identifier.             |
| `finding_id` | string                      | FK to `Finding.id`.                     |
| `reviewer`   | string                      | Reviewer handle that made the decision. |
| `decision`   | enum `approved \| rejected` | Reviewer outcome for the finding.       |
| `decided_at` | timestamp                   | When the decision was recorded.         |
| `comment`    | string                      | Reviewer rationale or rejection note.   |

**Links**

- `ReviewerDecision` `1` → `1` `Finding`

## Object: `Attestation`

Published output after reviewer approval.

| Field          | Type      | Description                                              |
| -------------- | --------- | -------------------------------------------------------- |
| `id`           | string    | Stable attestation identifier.                           |
| `case_id`      | string    | FK to `ComplianceCase.id`.                               |
| `finding_ids`  | string[]  | Approved findings included in the published attestation. |
| `published_at` | timestamp | When the attestation was published.                      |
| `signed_by`    | string    | Reviewer handle that signed the attestation.             |

**Links**

- `Attestation` `*` → `1` `ComplianceCase`
