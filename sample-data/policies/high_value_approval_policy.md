# High Value Approval Policy

Applies to `CTRL-HVA-001`.

- `HVA-1.1` A reviewer must open a `ComplianceCase` for any commitment above USD 25,000.
- `HVA-1.2` The case must include the request ticket, the approval thread, and a signed contract artifact before `PublishAttestation` may succeed.
- `HVA-2.1` Approval authority must match the amount band referenced in the ticket and the approval thread.
- `HVA-2.2` Commitments from USD 25,001 to USD 50,000 require reviewer approval.
- `HVA-2.3` Commitments above USD 50,000 require finance-director approval unless a written exception memo is cited.
- `HVA-3.1` The signed contract artifact must name the signer and the effective date.
- `HVA-3.2` If the signed contract is missing, the `Finding` must return `confidence = "insufficient evidence"`.
- `HVA-4.1` If the cited approver title conflicts with the amount band, the conflict must appear explicitly in `Finding.conflicts`.
