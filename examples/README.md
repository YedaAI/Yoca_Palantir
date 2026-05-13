# Examples

Runnable local walkthroughs that do not require a Foundry tenant.

## `01-high-value-approval.ts`

Demonstrates `CTRL-HVA-001`, the high-value approval control.

Run it with:

```sh
pnpm example:high-value-approval
```

What it shows:

- the fixture case metadata for `CASE-001`
- the control requirement and required artifacts
- the evidence documents attached to the case
- the draft `Finding` Yoca surfaces to the reviewer

This example is deterministic and uses the generated local fixture instead of a live model call.
