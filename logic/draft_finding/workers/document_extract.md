# `draft_finding` worker — `document_extract`

This worker delegates to the `logic/document_extract` flow for each evidence artifact in the case.

Responsibilities:

- call the deterministic extraction boundary when `extracted_facts` are missing
- return typed artifact facts plus the evidence-document id
- report extraction failures as missing-evidence candidates

The worker never writes to the ontology and never infers policy.
