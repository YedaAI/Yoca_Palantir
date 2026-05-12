# Security Policy

## Supported scope

This repository is a public demo. It should only contain synthetic data,
sample policies, and local fixtures. Customer data, real credentials, and
private policy corpora do not belong here.

The README's [Privacy and security](./README.md#privacy-and-security)
section is the operator-facing summary. This document is the threat-model
and reporting reference.

## Threat model

Yoca's value is the reviewer's trust that every claim in a published
`Attestation` is faithful to cited evidence. The threat model is organized
around what could break that trust.

### Asset

A reviewer-approved `Attestation` and the `Finding` it certifies. The
`Finding`'s `claim`, `citations`, `missing_evidence`, and `confidence` fields
are the trust contract.

### Attackers and primary mitigations

1. **Malicious evidence document.** A ticket body, email, or PDF that
   contains text designed to coerce the agent into ignoring its system
   prompt, fabricating citations, or marking missing evidence as present.
   - *Mitigation:* prompt-injection boundary in `functions/extraction/`;
     evidence text passed as data, not instructions; the model self-reports
     the scrub via `sanitized_for_model: boolean`.
   - *Regression gate:* 6 deterministic cases in
     [`evals/prompt_injection/`](./evals/prompt_injection), run in CI on
     every push without a model key.

2. **Hallucinating model.** A `claim` that asserts a fact not grounded in
   any cited `EvidenceDocument`, or `confidence = "supported"` for an
   ungrounded ask.
   - *Mitigation:* every `Finding` is schema-validated; missing citations
     surface as `missing_evidence` and block publish; reject-don't-coerce on
     schema failure (architecture §6.2).
   - *Regression gate:* 6 must-fail cases in
     [`evals/hallucination_checks/`](./evals/hallucination_checks) that
     require `confidence = "insufficient evidence"` for ungrounded asks
     (unknown contract date, out-of-scope amount, empty evidence pack, etc.).

3. **Unapproved publish path.** A code or workflow change that allows an
   `Attestation` to be created without a matching approved
   `ReviewerDecision`, or that bypasses the `missing_evidence` non-empty
   block.
   - *Mitigation:* `PublishAttestation` is gated by `checkPublishAttestation`
     in [`functions/rules/check.ts`](./functions/rules/check.ts); only typed
     Actions write to the ontology.
   - *Regression gate:* unit tests in `app/src/osdk/client.test.ts` pin the
     reviewer-decision invariant; the golden cases in
     [`evals/golden_cases/`](./evals/golden_cases) exercise the approve/reject
     paths end-to-end.

4. **Secret exfiltration.** `ANTHROPIC_API_KEY` reaching the browser, a
   committed `.env`, or a key surfacing in a log/audit-event payload.
   - *Mitigation:* the key lives in the Vite dev process; the browser
     receives only `{ key_present: boolean }` from `/api/redraft/status`;
     `allowDangerouslyBrowserAccess` is deliberately unused;
     [`.gitignore`](./.gitignore) covers `.env`, `.env.*.local`, and
     local-override evidence files; secret scanning + push protection should
     be enabled on the GitHub repo (see the launch checklist).

5. **Silent audit drop.** A model touch (redraft) or rule check that
   mutates state without leaving a trail.
   - *Mitigation:* every governed Action and every `replaceFindingDraft`
     call writes an `AuditEvent` via `insertAuditEvent`
     ([`app/src/osdk/client.ts`](./app/src/osdk/client.ts)). Reviewer
     identity, timestamp, and a structured `data` payload are required at
     insert time.

### Out of scope for the demo

Enterprise security primitives are inherited from the Foundry deployment, not
re-implemented in this repo: authentication, SSO, RBAC, tenant isolation,
encryption at rest, KMS rotation, data residency, DLP, PII minimization at
ingest, immutable/signed audit logs. The patterns above demonstrate the
*shape*; Foundry provides the *durability*.

## Reporting a vulnerability

Email `security@yeda-ai.com` with:

- a short summary of the issue
- affected files or commands
- reproduction steps
- impact assessment, if known

Please avoid filing public issues for suspected vulnerabilities until the
maintainers have had time to assess the report.

If you discover a regression in one of the eval gates above
(`evals/prompt_injection`, `evals/hallucination_checks`,
`evals/golden_cases`), treat it as a security report — those gates are the
contract.

## Secrets and data handling

- Never commit API keys, tokens, or `.env` files.
- Never commit non-synthetic evidence artifacts.
- Treat prompt-injection regressions and citation-loss regressions as security
  issues because they weaken reviewer trust boundaries.
