# OSDK fixture architecture

This folder is the literal substrate swap point for Yoca.

## What is here today

- `types.ts` mirrors the Yoca ontology-facing object shapes used by the app
- `object-defs.ts` defines OSDK-style object and action handles
- `client.ts` exposes the async client surface the screens consume:
  - `client(ObjectDef).where(filter).fetchPage()`
  - `client(ObjectDef).fetchOne(id)`
  - `client.applyAction(ActionDef, input)`
- `useOsdkQuery.ts` keeps async reads uniform across routes
- `fixture.gen.ts` is generated from `sample-data/` and backs the local demo

## Why this shape matters

The React routes should not care whether the data comes from:

1. the local generated fixture
2. a staging Foundry tenant
3. a production tenant's generated OSDK package

That is why the route code only talks to `client(...)`, object defs, and typed actions.

## Swapping to a real tenant

When you have a generated tenant SDK, the intended diff is:

1. replace the fixture-backed `client.ts` implementation with thin wrappers over your real OSDK client
2. replace or align `object-defs.ts` with the generated object/action definitions
3. keep `useOsdkQuery.ts`, the route components, and the reviewer UX intact

If the swap requires rewriting screens, the local fixture drifted too far from the target API and should be corrected here.

## Guardrails

- LLM-driven drafting stays outside this folder
- Ontology writes still route through typed actions
- Reviewer flows should continue to work if the underlying data source changes
