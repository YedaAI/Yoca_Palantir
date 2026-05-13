# Order SLA Policy

Applies to `CTRL-SLA-001`.

- `SLA-1.1` Reviewers must open a `ComplianceCase` when a delivery, claims, or remediation milestone is forecast to miss its promised due date.
- `SLA-1.2` The case must reference the originating operational event and the current promised due date.
- `SLA-2.1` A customer-facing notice is required before an attestation can be published when the due date slips beyond the agreed service window.
- `SLA-2.2` If the customer accepts a revised due date within the active window, the reviewer may document the acceptance instead of escalating.
- `SLA-3.1` When the due date has already been missed, the reviewer must log an escalation note no later than one business day after the customer notice.
- `SLA-3.2` If either the customer notice or the escalation note is missing, the `Finding` must mark the case as insufficient evidence.
- `SLA-4.1` Conflicting dates across cited artifacts must be surfaced in `Finding.conflicts`; the model may not silently choose one.
