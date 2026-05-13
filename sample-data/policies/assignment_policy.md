# Assignment Policy

Applies to `CTRL-ASSIGN-001`.

- `ASSIGN-1.1` A reviewer must open a `ComplianceCase` whenever operational records disagree on the current owner of an in-scope work item.
- `ASSIGN-1.2` The case must preserve both ownership values in the evidence set; the reviewer may not normalize them away before review.
- `ASSIGN-2.1` Every ownership reassignment requires a request ticket plus an assignment note that explains why the target owner is correct.
- `ASSIGN-2.2` If the reassignment crosses region or queue boundaries, a reviewer signoff artifact is also required.
- `ASSIGN-3.1` When the signoff artifact is missing, the `Finding` must mark the case as insufficient evidence.
- `ASSIGN-3.2` When two cited assignment notes disagree, the contradiction must be surfaced in `Finding.conflicts`.
- `ASSIGN-4.1` Analysts may request evidence or draft findings, but only reviewers may approve reassignment findings for publication.
