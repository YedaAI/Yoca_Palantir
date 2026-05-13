# Pull request

## Summary

<!-- 1–3 bullets. Prefer why over what. -->

-

## Test plan

- [ ] `pnpm -r typecheck` passes
- [ ] `pnpm -r lint` passes
- [ ] `pnpm --filter @yoca/functions test` passes (if touching `functions/`)
- [ ] `pnpm --filter @yoca/evals test` passes (if touching `evals/`)
- [ ] `pnpm --filter @yoca/evals eval:smoke` passes (if touching CI or runner wiring)
- [ ] Manual UI check (if touching `app/`)

## Public-vs-commercial check

- [ ] Nothing in this PR belongs in the commercial-only side: no tuned production prompts, no customer data, no tenant connectors, no private deployment scripts.

## Notes for reviewers

<!-- Anything non-obvious. Edge cases you considered. Decisions you made and why. -->
