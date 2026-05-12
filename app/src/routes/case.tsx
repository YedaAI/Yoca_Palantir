import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { DecisionDrawer } from "../components/DecisionDrawer.js";
import { DraftFindingPanel, type RedraftStatus } from "../components/DraftFindingPanel.js";
import { EvidenceViewer } from "../components/EvidenceViewer.js";
import { MissingEvidenceChecklist } from "../components/MissingEvidenceChecklist.js";
import { client, artifactLabel } from "../osdk/client.js";
import {
  AttestationDef,
  ComplianceCaseDef,
  ControlRequirementDef,
  EvidenceDocumentDef,
  EvidenceRequestDef,
  FindingDef,
  RemediationTaskDef,
  RequestEvidenceAction,
  ReviewerDecisionDef,
} from "../osdk/object-defs.js";
import type {
  ArtifactType,
  EvidenceRequest,
  RemediationTask,
  ReviewerDecision,
} from "../osdk/types.js";
import { useOsdkQuery } from "../osdk/useOsdkQuery.js";
import { formatDate } from "../lib/format.js";

// Vocabulary used to filter redraft responses before writing them back to the
// fixture. Mirrors the `ArtifactType` union in `osdk/types.ts`; a model that
// invents a non-vocabulary string is dropped rather than rendered as a missing
// artifact the UI cannot label.
const ARTIFACT_TYPE_VOCAB: ReadonlySet<ArtifactType> = new Set<ArtifactType>([
  "request_ticket",
  "approval_thread",
  "signed_contract",
  "customer_notification",
  "escalation_note",
  "assignment_note",
  "manager_signoff",
]);

function defaultDueDate(): string {
  const due = new Date();
  due.setDate(due.getDate() + 2);
  return due.toISOString().slice(0, 10);
}

export function CaseRoute(): JSX.Element {
  const { caseId = "" } = useParams<{ caseId: string }>();
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string | null>(null);
  const [requestArtifact, setRequestArtifact] = useState<ArtifactType | null>(null);
  const [requestReason, setRequestReason] = useState("");
  const [requestDueDate, setRequestDueDate] = useState(defaultDueDate());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [redraftKeyAvailable, setRedraftKeyAvailable] = useState<boolean | null>(null);
  const [redraftStatus, setRedraftStatus] = useState<RedraftStatus>({ kind: "idle" });
  // Tracks when the reviewer pulled a fresh model draft this session. Drives
  // the `Fixture draft` / `Model draft` pill on the panel (architecture §5.4).
  const [redraftedAt, setRedraftedAt] = useState<string | null>(null);

  // Probe the dev-server bridge once on mount so the button can reflect the
  // current ANTHROPIC_API_KEY state. In a production bundle the endpoint
  // returns nothing (no middleware) and we degrade to a disabled button.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/redraft/status", {
          headers: { Accept: "application/json" },
        });
        if (!response.ok) {
          if (!cancelled) {
            setRedraftKeyAvailable(false);
          }
          return;
        }
        const payload = (await response.json()) as { key_present?: unknown };
        if (!cancelled) {
          setRedraftKeyAvailable(payload.key_present === true);
        }
      } catch {
        if (!cancelled) {
          setRedraftKeyAvailable(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const query = useOsdkQuery(async () => {
    const caseRecord = await client(ComplianceCaseDef).fetchOneOrNull(caseId);
    if (caseRecord === null) {
      return null;
    }

    const [
      control,
      evidencePage,
      findingsPage,
      decisionsPage,
      attestationsPage,
      requestsPage,
      remediationPage,
    ] = await Promise.all([
      client(ControlRequirementDef).fetchOneOrNull(caseRecord.control_requirement_id),
      client(EvidenceDocumentDef).where({ case_id: caseId }).fetchPage(),
      client(FindingDef).where({ case_id: caseId }).fetchPage(),
      client(ReviewerDecisionDef).fetchPage(),
      client(AttestationDef).where({ case_id: caseId }).fetchPage(),
      client(EvidenceRequestDef).where({ case_id: caseId }).fetchPage(),
      client(RemediationTaskDef).where({ case_id: caseId }).fetchPage(),
    ]);

    const finding = findingsPage.data[0] ?? null;
    const caseDecisions =
      finding === null
        ? []
        : decisionsPage.data
            .filter((decision: ReviewerDecision) => decision.finding_id === finding.id)
            .sort((left: ReviewerDecision, right: ReviewerDecision) =>
              right.decided_at.localeCompare(left.decided_at),
            );

    return {
      attestation: attestationsPage.data[0] ?? null,
      audit: client.recentAuditEvents(caseId),
      caseRecord,
      control,
      decisions: caseDecisions,
      evidence: evidencePage.data.sort((left, right) =>
        left.uploaded_at.localeCompare(right.uploaded_at),
      ),
      finding,
      remediationTasks: remediationPage.data.sort((left: RemediationTask, right: RemediationTask) =>
        right.created_at.localeCompare(left.created_at),
      ),
      requests: requestsPage.data.sort((left: EvidenceRequest, right: EvidenceRequest) =>
        right.requested_at.localeCompare(left.requested_at),
      ),
    } satisfies {
      attestation: (typeof attestationsPage.data)[number] | null;
      audit: ReturnType<typeof client.recentAuditEvents>;
      caseRecord: typeof caseRecord;
      control: typeof control;
      decisions: ReviewerDecision[];
      evidence: typeof evidencePage.data;
      finding: typeof finding;
      remediationTasks: RemediationTask[];
      requests: EvidenceRequest[];
    };
  }, [caseId, refreshTick]);

  useEffect(() => {
    if (query.status !== "ready" || query.data === null) {
      return;
    }

    const readyData = query.data;
    const firstEvidenceId = readyData.evidence[0]?.id ?? null;
    setSelectedEvidenceId((current) => {
      if (current !== null && readyData.evidence.some((document) => document.id === current)) {
        return current;
      }
      return firstEvidenceId;
    });
  }, [query.status, query.data]);

  async function redraftFindingFromModel(findingId: string): Promise<void> {
    if (query.status !== "ready" || query.data === null) {
      return;
    }
    setRedraftStatus({ kind: "loading" });
    try {
      const response = await fetch("/api/redraft", {
        body: JSON.stringify({ case_id: query.data.caseRecord.id }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      if (!response.ok) {
        const errorPayload = (await response.json().catch(() => ({}))) as { error?: unknown };
        const message =
          typeof errorPayload.error === "string" && errorPayload.error.length > 0
            ? errorPayload.error
            : `Redraft failed with status ${String(response.status)}.`;
        setRedraftStatus({ kind: "error", message });
        return;
      }
      const draft = (await response.json()) as {
        citations: string[];
        claim: string;
        confidence: "supported" | "mixed" | "insufficient evidence";
        conflicts: string[];
        missing_evidence: string[];
      };
      // Defensive narrowing: the dev-server validator pins the *shape* of
      // `missing_evidence` (string[]), but the fixture's `Finding` type uses
      // the narrower `ArtifactType` union. Filter to the vocabulary the
      // reviewer UI knows about so a model invention can't sneak in.
      const narrowedMissing = draft.missing_evidence.filter((entry): entry is ArtifactType =>
        ARTIFACT_TYPE_VOCAB.has(entry as ArtifactType),
      );
      client.replaceFindingDraft({
        actor: query.data.caseRecord.reviewer,
        citations: draft.citations,
        claim: draft.claim,
        confidence: draft.confidence,
        conflicts: draft.conflicts,
        finding_id: findingId,
        missing_evidence: narrowedMissing,
      });
      setRedraftedAt(new Date().toISOString());
      setRedraftStatus({ kind: "idle" });
      setRefreshTick((value) => value + 1);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : String(caughtError);
      setRedraftStatus({ kind: "error", message });
    }
  }

  async function submitRequestEvidence(): Promise<void> {
    if (query.status !== "ready" || query.data === null || requestArtifact === null) {
      return;
    }

    setRequestSubmitting(true);
    setRequestError(null);

    try {
      await client.applyAction(RequestEvidenceAction, {
        artifact_type: requestArtifact,
        case_id: query.data.caseRecord.id,
        due_by: `${requestDueDate}T17:00:00Z`,
        reason: requestReason,
        requested_by: query.data.caseRecord.reviewer,
      });
      setRefreshTick((value) => value + 1);
      setRequestArtifact(null);
      setRequestReason("");
      setRequestDueDate(defaultDueDate());
    } catch (caughtError) {
      setRequestError(caughtError instanceof Error ? caughtError.message : String(caughtError));
    } finally {
      setRequestSubmitting(false);
    }
  }

  if (query.status === "error") {
    return <p className="error-banner">{query.error.message}</p>;
  }

  if (query.status === "loading") {
    return <p className="empty-state">Loading case detail...</p>;
  }

  if (query.data === null) {
    return (
      <section className="panel">
        <p className="empty-state">Case {caseId} was not found in the fixture.</p>
        <Link to="/queue" className="text-button">
          Back to queue
        </Link>
      </section>
    );
  }

  const {
    attestation,
    audit,
    caseRecord,
    control,
    decisions,
    evidence,
    finding,
    remediationTasks,
    requests,
  } = query.data;

  if (control === null || finding === null) {
    return (
      <section className="panel">
        <p className="empty-state">Control or finding data is missing for {caseRecord.id}.</p>
      </section>
    );
  }

  return (
    <section className="stack-lg">
      <Link to="/queue" className="back-link">
        Back to queue
      </Link>

      <header className="detail-hero">
        <div>
          <p className="eyebrow">{caseRecord.control_requirement_id}</p>
          <h2>{caseRecord.title}</h2>
          <p className="hero-copy">{caseRecord.summary}</p>
          <div className="hero-meta">
            <span>Reviewer {caseRecord.reviewer}</span>
            <span>Opened {formatDate(caseRecord.opened_at)}</span>
            <span>Clause {control.policy_clause}</span>
          </div>
        </div>
        <div className="detail-hero-side">
          <span className={`state-pill state-${caseRecord.state}`}>{caseRecord.state}</span>
          <div className="business-event-card">
            <h3>Business events</h3>
            <ul className="plain-list mono-list">
              {caseRecord.business_event_refs.map((reference) => (
                <li key={reference}>{reference}</li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      <div className="detail-grid">
        <div className="stack-lg">
          <EvidenceViewer
            evidence={evidence}
            selectedEvidenceId={selectedEvidenceId}
            onSelect={setSelectedEvidenceId}
          />

          <section className="panel">
            <div className="panel-header">
              <h2>Case activity</h2>
              <span className="count-pill">{audit.length} event(s)</span>
            </div>
            {audit.length === 0 ? (
              <p className="empty-state">
                No governed actions have been recorded for this case yet.
              </p>
            ) : (
              <div className="summary-list">
                {audit.map((event) => (
                  <div key={event.id} className="summary-row static">
                    <div>
                      <strong>{event.kind}</strong>
                      <p>{event.summary}</p>
                    </div>
                    <span className="summary-date">{formatDate(event.happened_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="stack-lg">
          <MissingEvidenceChecklist
            evidence={evidence}
            missingEvidence={finding.missing_evidence}
            onRequestEvidence={(artifactType) => {
              setRequestArtifact(artifactType);
              setRequestReason(`Need ${artifactLabel(artifactType)} before reviewer can publish.`);
            }}
            requiredArtifacts={control.required_artifacts}
          />

          {requestArtifact !== null ? (
            <section className="panel panel-accent">
              <div className="panel-header">
                <h2>Request evidence</h2>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setRequestArtifact(null)}
                >
                  Cancel
                </button>
              </div>
              <p className="panel-note">
                Requesting <strong>{artifactLabel(requestArtifact)}</strong> for case{" "}
                {caseRecord.id}.
              </p>
              <label className="field">
                <span>Reason</span>
                <textarea
                  rows={3}
                  value={requestReason}
                  onChange={(event) => setRequestReason(event.target.value)}
                />
              </label>
              <label className="field">
                <span>Due by</span>
                <input
                  type="date"
                  value={requestDueDate}
                  onChange={(event) => setRequestDueDate(event.target.value)}
                />
              </label>
              {requestError !== null ? <p className="error-banner">{requestError}</p> : null}
              <div className="drawer-actions">
                <button
                  type="button"
                  className="primary-button"
                  disabled={requestSubmitting || requestReason.trim().length === 0}
                  onClick={() => void submitRequestEvidence()}
                >
                  {requestSubmitting ? "Recording..." : "Record request"}
                </button>
              </div>
            </section>
          ) : null}

          <DraftFindingPanel
            draftSource={redraftedAt === null ? "fixture" : "model"}
            finding={finding}
            onJumpToCitation={(evidenceId) => setSelectedEvidenceId(evidenceId)}
            onRedraft={() => {
              void redraftFindingFromModel(finding.id);
            }}
            onReview={() => setDrawerOpen(true)}
            redraftKeyAvailable={redraftKeyAvailable ?? false}
            redraftStatus={redraftStatus}
            redraftedAt={redraftedAt}
          />

          <section className="panel">
            <div className="panel-header">
              <h2>Reviewer outcomes</h2>
              <span className="count-pill">{decisions.length} decision(s)</span>
            </div>
            {decisions.length === 0 ? (
              <p className="empty-state">No reviewer decisions yet.</p>
            ) : (
              <div className="summary-list">
                {decisions.map((decision) => (
                  <div key={decision.id} className="summary-row static">
                    <div>
                      <strong>{decision.decision}</strong>
                      <p>
                        {decision.reviewer} · {decision.comment || "No comment"}
                      </p>
                    </div>
                    <span className="summary-date">{formatDate(decision.decided_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2>Attestation and follow-up</h2>
            </div>
            {attestation === null ? (
              <p className="empty-state">No attestation published for this case yet.</p>
            ) : (
              <div className="attestation-card">
                <strong>{attestation.id}</strong>
                <p>
                  Signed by {attestation.signed_by} on {formatDate(attestation.published_at)}
                </p>
              </div>
            )}

            {requests.length > 0 ? (
              <div className="subpanel">
                <h3>Evidence requests</h3>
                <ul className="plain-list">
                  {requests.map((request) => (
                    <li key={request.id}>
                      {artifactLabel(request.artifact_type)} due {request.due_by.slice(0, 10)} ·{" "}
                      {request.reason}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {remediationTasks.length > 0 ? (
              <div className="subpanel">
                <h3>Remediation tasks</h3>
                <ul className="plain-list">
                  {remediationTasks.map((task) => (
                    <li key={task.id}>
                      {task.owner} · {task.task_summary}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        </div>
      </div>

      {drawerOpen ? (
        <DecisionDrawer
          caseRecord={caseRecord}
          finding={finding}
          onClose={() => setDrawerOpen(false)}
          onApplied={() => {
            setDrawerOpen(false);
            setRefreshTick((value) => value + 1);
          }}
        />
      ) : null}
    </section>
  );
}
