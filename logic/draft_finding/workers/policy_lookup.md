# `draft_finding` worker — `policy_lookup`

This worker delegates to the `logic/policy_lookup` flow for the case's control requirement.

Responsibilities:

- retrieve the clause family and keyword-matched passages
- preserve clause ids and snippet offsets
- return an empty passage set when retrieval fails instead of fabricating policy support

The worker never interprets the evidence in isolation; it only grounds the final drafter in policy text.
