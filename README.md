# Yoca: Reviewer-Grade Compliance Evidence Desk on Palantir Foundry

[![CI](https://img.shields.io/github/actions/workflow/status/YedaAI/Yoca_Palantir/ci.yml?branch=main&label=CI)](https://github.com/YedaAI/Yoca_Palantir/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](./LICENSE)
[![Node](https://img.shields.io/badge/node-22-green)](./.nvmrc)
[![Evals](https://img.shields.io/badge/injection%20boundary-6%2F6-success)](./evals/prompt_injection)
[![Built on Palantir Foundry](https://img.shields.io/badge/built%20on-Palantir%20Foundry-0066cc)](https://www.palantir.com/docs/foundry/aip/overview)

[Visit Yeda AI](https://www.yeda-ai.com) · [Contact us](https://www.yeda-ai.com/contact) · [Watch the short walkthrough video](./media/demo.webm) · [Build this on Foundry — talk to Yeda](https://www.yeda-ai.com/contact)

**Yoca gathers evidence, cites policy, flags missing artifacts, and only publishes an attestation after a human reviewer signs off.**

![Yoca hero](./media/demo.gif)

Need the production version with tuned prompts, larger evals, tenant connectors, and deployment support? [Talk to Yeda](https://www.yeda-ai.com/contact).

## Why this repo matters

- It turns a 30–60 minute evidence-pack review into a guided sign-off flow with citations on every claim.
- It shows a serious AI pattern: cited findings, typed actions, hallucination/injection guards, and explicit human approval.
- It maps one real compliance use case cleanly across Palantir Foundry surfaces instead of stopping at prompt snippets.
- It is the public, open-source slice of Yeda AI's Yoca agent, not a toy mockup.

## Who this is for

- Compliance, risk, and internal-audit engineering teams evaluating governed AI.
- Palantir Foundry teams looking for a concrete Ontology + AIP Logic + OSDK pattern.
- Developers who want to study citation-first, human-in-the-loop agent design.
- Prospective Yeda customers who care more about reviewability than raw automation.

## Product snapshots

Prefer a lighter-weight animated walkthrough first? [Open the walkthrough GIF](./media/demo.gif).

**Overview**

![Yoca overview](./media/frames/01-home.png)

**Active case queue**

![Yoca queue](./media/frames/02-queue.png)

**Case detail with the AI agent surface (Redraft with model)**

![Yoca case detail](./media/frames/03-case.png)

**Sign-off drawer before attestation**

![Yoca sign-off drawer](./media/frames/04-drawer.png)

**Attestation history**

![Yoca attestation history](./media/frames/05-attestations.png)

## What this is

This repo is the open-source slice of Yeda AI's **Yoca Compliance Evidence Desk**, built on Palantir Foundry.

A reviewer preparing an evidence pack for a high-value approval, an SLA breach, or an ownership-conflict policy normally clicks between tickets, emails, and contracts, reconstructs the decision path by hand, and writes the call up by memory. Yoca collapses that work into a case queue, an evidence viewer, a typed `Finding` with citations, and an attestation path that only unlocks once a reviewer signs off. The AI agent stays visible: every draft is labeled `Fixture draft` or `Model draft · HH:MM` so the operator always knows whether they are reading the local heuristic or a fresh `logic/draft_finding` call.

### How Yoca works at a glance

```mermaid
flowchart LR
    A["Business event<br/>+ control policy"] --> B["ComplianceCase"]
    B --> C["Evidence pack<br/>tickets, emails, PDFs"]
    C --> D["AIP Logic<br/>draft_finding"]
    D --> E["Finding<br/>claim + citations + gaps"]
    E --> F["Reviewer sign-off<br/>ReviewerDecision"]
    F --> G["PublishAttestation<br/>or remediation follow-up"]
```

### How a reviewer uses Yoca

1. **Open a case** from the queue — Yoca shows the control requirement, the required artifacts, and the evidence already attached.
2. **Scan the evidence pack** in the side-by-side viewer; the extracted-facts panel lines up with the raw artifact text so citations are inspectable.
3. **Read the drafted `Finding`** — claim, citations (clickable), confidence, missing-evidence list, and conflict notes are all on screen.
4. **Pull a fresh model draft** with **Redraft with model** when the fixture's heuristic is not enough. The button calls `logic/draft_finding` via the dev-server proxy; no key, no call.
5. **Sign off** — approving routes through `ApproveFinding` + `PublishAttestation` actions and writes a `ReviewerDecision`. Rejection still writes one, with the comment captured.
6. **The audit row appears** in Case activity and in Attestation history; no `Attestation` is published if `missing_evidence` is non-empty.

### Where the AI agent shows up

Yoca pulls one case through the model on reviewer demand, never as a background queue scan. The agent is `logic/draft_finding`, which fans out to `document_extract` and `policy_lookup` workers, then assembles a typed `Finding` that must cite every claim. The only external service called is **Anthropic's Messages API** (`claude-sonnet-4-6` by default) via `logic/run-flow.ts`. Without `ANTHROPIC_API_KEY` no network call is made — the Redraft button stays disabled, the fixture draft stays on screen, and the workflow still ships. The UI surface (source pill, agent explainer, schema-error path) is in `app/src/components/DraftFindingPanel.tsx`; the dev-server bridge is `app/server/redraft.ts`.

## Privacy and security

Yoca is a governed AI pattern, not a free-form assistant. The trust boundary is enforced in the ontology, the rule layer, and the eval suite — not by hoping the model behaves.

- **Citation-first.** Every claim in a `Finding` must cite an `EvidenceDocument`. Claims without citations are flagged in `missing_evidence` and block publish. Reviewers click each citation to inspect the source artifact (`app/src/components/EvidenceViewer.tsx`).
- **Reviewer-gated writeback.** No `Attestation` publishes without a `ReviewerDecision` with `decision = "approved"`. LLMs only draft; only typed Actions (`ApproveFinding`, `RejectFinding`, `RequestEvidence`, `CreateRemediationTask`, `PublishAttestation`) write to the ontology. See [`functions/rules/check.ts`](./functions/rules/check.ts).
- **Prompt-injection boundary.** Evidence text is treated as data, not instructions. The sanitizer runs in `functions/extraction/` and the model self-reports the scrub via `sanitized_for_model: boolean` in `DraftFindingOutput`. The 6/6 injection cases in [`evals/prompt_injection/`](./evals/prompt_injection) are a deterministic CI gate.
- **Hallucination must-fail set.** [`evals/hallucination_checks/`](./evals/hallucination_checks) pins `confidence = "insufficient evidence"` for six ungrounded asks (unknown contract date, out-of-scope amount, empty pack, etc.). A model that invents a confident answer fails the eval.
- **Reject-don't-coerce on schema failure.** If `draft_finding` returns invalid JSON twice in a row, the orchestrator surfaces the validation reason instead of patching it. The previous draft stays on screen and the reviewer chooses whether to retry (architecture §6.2; UI in `DraftFindingPanel.tsx:164-187`).
- **Audit trail of every governed touch.** Every Action — and every model redraft — writes an `AuditEvent` with actor, timestamp, and a structured `data` payload. The trail is visible in Case activity, Attestation history, and the Overview's recent audit panel.
- **Secrets stay server-side.** `ANTHROPIC_API_KEY` lives in the Vite dev process; the browser only sees a `key_present: boolean`. `allowDangerouslyBrowserAccess` is deliberately unused. `.env`, `.env.*.local`, and customer-data overrides (`*.local.csv`, `sample-data/evidence-local/`) are gitignored.

Suspected vulnerabilities — including prompt-injection or citation-loss regressions — go to `security@yeda-ai.com`. See [`SECURITY.md`](./SECURITY.md) for the full threat model and reporting flow.

### What this demo does not do

This repo is the open-source slice. Enterprise security primitives belong to the **Foundry tenant**, not to the demo:

- No authentication, SSO, RBAC, or tenant isolation — Foundry provides these.
- No encryption at rest, KMS rotation, or data-residency controls — Foundry provides these.
- No DLP, PII minimization, or content-classification at ingest — Pipeline Builder + Functions handle these in a real tenant.
- No immutable/signed audit log — the in-memory `AuditEvent` stream demonstrates the *shape*; Foundry's audit subsystem provides the durability.
- No real customer data, real credentials, or real evidence — `sample-data/` is synthetic by policy. See [`SECURITY.md`](./SECURITY.md).

The architecture is identical to a real Foundry deployment; only the substrate changes. [Talk to Yeda](https://www.yeda-ai.com/contact) for the production build.

## Quickstart

Get from clone to the local reviewer desk in under 5 minutes.

```sh
# Prerequisites: Node 22 (see .nvmrc), pnpm 9
git clone https://github.com/YedaAI/Yoca_Palantir.git
cd Yoca_Palantir

# Install workspace deps
pnpm install

# Generate the local OSDK fixture from sample-data/
pnpm --filter @yoca/app fixture:generate

# Start the reviewer desk
pnpm --filter @yoca/app dev
```

Open **http://localhost:5173/** and you should see the reviewer desk with overview, queue, case detail, and attestation-history screens backed by the local fixture (10 seed cases under `sample-data/cases/`).

Prefer one command? `./scripts/local.sh` wraps install + fixture + dev (and has subcommands for `gates`, `eval-full`, `redraft CASE-001`, and `capture`).

### Deterministic eval gate

```sh
pnpm --filter @yoca/evals eval:injection
```

This runs the 6 prompt-injection boundary cases against `functions/extraction/parse.ts` without a model API key. It is the same deterministic gate CI runs on every push, alongside `eval:smoke`, lint, typecheck, and the 54 unit tests.

### Full eval set

```sh
ANTHROPIC_API_KEY=... pnpm --filter @yoca/evals eval:golden
ANTHROPIC_API_KEY=... pnpm --filter @yoca/evals eval:hallucination
```

The golden set (16 cases) routes through `logic/draft_finding` for representative findings; the hallucination must-fail set (6 cases) pins `confidence = "insufficient evidence"` for ungrounded asks. Without a key both commands exit `1` with a clean missing-key message — no stack trace.

### Runnable terminal example

```sh
pnpm example:high-value-approval
```

[`examples/01-high-value-approval.ts`](./examples/01-high-value-approval.ts) walks one case (`CASE-001`) through evidence collection, citation listing, and a fixture-drafted `Finding` with no Foundry tenant required.

## How it maps to Palantir Foundry

```mermaid
flowchart LR
    A["Operational records<br/>(orders, customers)"] --> B["Pipeline Builder"]
    C["Policy library<br/>(markdown)"] --> B
    D["Evidence uploads<br/>(tickets, emails, PDFs)"] --> B
    B --> E["Ontology: ComplianceCase / ControlRequirement / EvidenceDocument / Finding / ReviewerDecision / Attestation"]
    E --> F["AIP Chatbot Studio: Yoca experience"]
    F --> G["AIP Logic: document_extract, policy_lookup, draft_finding, summarize_for_reviewer"]
    G --> H["Functions: parsers, citation_resolver, rule_checks, attestation_builder"]
    H --> E
    E --> I["Workshop / React reviewer app"]
    I --> J["Reviewer sign-off (ReviewerDecision)"]
    J --> K["Automate: missing-evidence alerts, overdue reviews"]
```

| Folder                          | Palantir product                                                                                                                          | Role                                                                                                     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [`sample-data/`](./sample-data) | [Pipeline Builder](https://www.palantir.com/docs/foundry/pipeline-builder/overview)                                                       | Synthetic policies, seed cases, operational CSVs, and evidence fixtures                                  |
| [`ontology/`](./ontology)       | [Ontology](https://www.palantir.com/docs/foundry/ontology/overview)                                                                       | `ComplianceCase`, `ControlRequirement`, `EvidenceDocument`, `Finding`, `ReviewerDecision`, `Attestation` |
| [`functions/`](./functions)     | [Functions](https://www.palantir.com/docs/foundry/functions/overview)                                                                     | Deterministic parsing, citation resolution, rules, and typed attestation building                        |
| [`logic/`](./logic)             | [AIP Logic](https://www.palantir.com/docs/foundry/logic) + [AIP Chatbot Studio](https://www.palantir.com/docs/foundry/chatbot-studio)     | `document_extract`, `policy_lookup`, `draft_finding`, `summarize_for_reviewer`                           |
| [`app/`](./app)                 | [OSDK](https://www.palantir.com/docs/foundry/ontology-sdk/overview) + [Workshop](https://www.palantir.com/docs/foundry/workshop/overview) | Reviewer queue, evidence viewer, sign-off drawer, attestation history                                    |
| [`automations/`](./automations) | [Automate](https://www.palantir.com/docs/foundry/automate/overview)                                                                       | Missing-evidence and overdue-review sketches                                                             |
| [`evals/`](./evals)             | [AIP Evals](https://www.palantir.com/docs/foundry/aip-evals/overview)                                                                     | Golden, injection, hallucination, and smoke-case runner                                                  |

For the production build — tuned prompts, larger eval sets, real connectors, deployment support — [talk to Yeda](https://www.yeda-ai.com/contact).

## Why Yeda

[Yeda AI](https://www.yeda-ai.com) builds governed AI agents that touch real systems of record. This repo showcases the smallest end-to-end Yeda pattern in public:

- a specific compliance workflow instead of a generic assistant,
- a model layer separated from deterministic policy and writeback,
- a human-in-the-loop sign-off object that records every decision,
- and an eval harness that makes prompt and policy changes reviewable.

Yoca is one named agent in the Yeda lineup. Two adjacent expansion points are already visible here:

- **Yopa** for governed order-exception reconciliation against the same operational substrate.
- **Yara** for reporting and narrative on the same audit-sensitive data.

## Build this for real

The architecture is intentionally the same between local and deployed; only the substrate changes. If you want the production version with tuned prompts, a larger eval set, real connectors, and tenant deployment support, [contact Yeda](https://www.yeda-ai.com/contact).

## GitHub launch checklist

Some repo-marketing settings live in GitHub rather than the file tree. The exact description, website, topics, and social-preview steps are in [`.github/7P.2-checklist.md`](./.github/7P.2-checklist.md).

## Sources

- Palantir Foundry: [AIP](https://www.palantir.com/docs/foundry/aip/overview), [Logic](https://www.palantir.com/docs/foundry/logic), [Chatbot Studio](https://www.palantir.com/docs/foundry/chatbot-studio), [Functions](https://www.palantir.com/docs/foundry/functions/overview), [Workshop](https://www.palantir.com/docs/foundry/workshop/overview), [Automate](https://www.palantir.com/docs/foundry/automate/overview), [OSDK](https://www.palantir.com/docs/foundry/ontology-sdk/overview), [AIP Evals](https://www.palantir.com/docs/foundry/aip-evals/overview).

## License

[Apache-2.0](./LICENSE). Copyright [Yeda AI](https://www.yeda-ai.com) — see [`NOTICE`](./NOTICE).
