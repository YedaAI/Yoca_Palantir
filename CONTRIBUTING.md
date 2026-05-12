# Contributing

## Ground rules

- Keep deterministic code in `functions/` and model-driven specs in `logic/` — the boundary is what makes the eval harness honest.
- Respect the public-vs-commercial boundary: the internal planning doc is held privately by Yeda AI; when in doubt about whether something belongs in this repo, ask the operator.
- Use absolute dates in commit messages.

## Local setup

1. Use the Node version in `.nvmrc`.
2. Install dependencies with `pnpm install`.
3. Run `pnpm -r lint`.
4. Run `pnpm -r typecheck`.
5. Run `pnpm --filter @yoca/evals eval:smoke`.

`./scripts/local.sh gates` runs typecheck + lint + tests + smoke + the deterministic injection eval in one command.

## Pull request expectations

- Keep changes scoped — small, well-described PRs land faster than broad scaffolding swings.
- Add or update tests when behavior changes.
- Do not add customer data, tuned production prompts, or private connectors.

## Review notes

When in doubt, land the smallest slice that makes the next user-visible change real.
