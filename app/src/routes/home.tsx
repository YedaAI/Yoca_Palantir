import { Link } from "react-router-dom";

import { ConfidenceDonutChart, ControlBarChart } from "../components/Charts.js";
import { client } from "../osdk/client.js";
import {
  AttestationDef,
  ComplianceCaseDef,
  FindingDef,
  ReviewerDecisionDef,
} from "../osdk/object-defs.js";
import { useOsdkQuery } from "../osdk/useOsdkQuery.js";
import { formatDate } from "../lib/format.js";

// Overview: live snapshot of the desk. Stat cards + two inline-SVG charts +
// recent reviewer decisions + queue snapshot + recent audit trail, all
// rendered inside the same panel chrome as the rest of the app.
export function Home(): JSX.Element {
  const query = useOsdkQuery(async () => {
    const [casesPage, findingsPage, attestationsPage, decisionsPage] = await Promise.all([
      client(ComplianceCaseDef).fetchPage(),
      client(FindingDef).fetchPage(),
      client(AttestationDef).fetchPage(),
      client(ReviewerDecisionDef).fetchPage(),
    ]);

    const activeCases = casesPage.data.filter((caseRecord) => caseRecord.state !== "published");
    const missingEvidenceCount = findingsPage.data.filter(
      (finding) => finding.missing_evidence.length > 0,
    ).length;
    const conflictCount = findingsPage.data.filter(
      (finding) => finding.conflicts.length > 0,
    ).length;
    const now = new Date("2026-05-12T12:00:00Z");
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const controls = [
      ...new Set(casesPage.data.map((caseRecord) => caseRecord.control_requirement_id)),
    ]
      .sort()
      .map((controlId) => ({
        controlId,
        count: casesPage.data.filter(
          (caseRecord) => caseRecord.control_requirement_id === controlId,
        ).length,
        href: `/queue?control=${encodeURIComponent(controlId)}`,
      }));
    const confidenceSlices = [
      { color: "#4ec3a3", confidence: "supported" },
      { color: "#f0a830", confidence: "mixed" },
      { color: "#e26d6d", confidence: "insufficient evidence" },
    ].map((item) => ({
      ...item,
      count: findingsPage.data.filter((finding) => finding.confidence === item.confidence).length,
      href: `/queue?confidence=${encodeURIComponent(item.confidence)}`,
    }));
    const recentDecisions = [...decisionsPage.data]
      .sort((left, right) => right.decided_at.localeCompare(left.decided_at))
      .slice(0, 5);

    return {
      activeCases,
      attestationCount: attestationsPage.data.length,
      attestationsThisWeek: attestationsPage.data.filter(
        (attestation) => new Date(attestation.published_at) >= weekAgo,
      ).length,
      conflictCount,
      controls,
      confidenceSlices,
      decisionsCount: decisionsPage.data.length,
      missingEvidenceCount,
      recentDecisions,
      recentAudit: client.recentAuditEvents().slice(0, 6),
    };
  }, []);

  if (query.status === "error") {
    return <p className="error-banner">{query.error.message}</p>;
  }

  if (query.status === "loading") {
    return <p className="empty-state">Loading the desk overview…</p>;
  }

  const stats = query.data;

  return (
    <section className="stack-lg">
      <div className="page-header">
        <h1>Overview</h1>
        <p className="page-sub">
          Live snapshot of the reviewer desk. Cases never publish until a human signs off.
        </p>
      </div>

      <div className="stat-grid">
        <StatCard
          label="Active cases"
          value={stats.activeCases.length}
          tone="neutral"
          href="/queue"
          hint="Open the queue →"
        />
        <StatCard
          label="Missing-evidence cases"
          value={stats.missingEvidenceCount}
          tone="warn"
          href="/queue?missing=1"
          hint="Cases waiting on evidence →"
        />
        <StatCard
          label="Conflict cases"
          value={stats.conflictCount}
          tone="accent"
          href="/queue?conflicts=1"
          hint="Cases with conflicts →"
        />
        <StatCard
          label="Attestations this week"
          value={stats.attestationsThisWeek}
          tone="ok"
          href="/attestations"
          hint="Attestation history →"
        />
        <StatCard
          label="Reviewer decisions"
          value={stats.decisionsCount}
          tone="neutral"
          href="/attestations"
          hint="Audit trail →"
        />
      </div>

      <div className="two-column">
        <section className="panel">
          <div className="panel-header">
            <h2>Cases by control</h2>
            <span className="count-pill">{stats.controls.length} controls</span>
          </div>
          <ControlBarChart data={stats.controls} />
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Findings by confidence</h2>
            <span className="count-pill">{stats.attestationCount} published</span>
          </div>
          <ConfidenceDonutChart data={stats.confidenceSlices} />
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Recent reviewer decisions</h2>
            <Link to="/attestations" className="text-button">
              Open history →
            </Link>
          </div>
          {stats.recentDecisions.length === 0 ? (
            <p className="empty-state">No reviewer decisions recorded yet.</p>
          ) : (
            <div className="summary-list">
              {stats.recentDecisions.map((decision) => (
                <div key={decision.id} className="summary-row static">
                  <div>
                    <strong>{decision.decision}</strong>
                    <p>
                      {decision.finding_id} · {decision.comment || "No comment"}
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
            <h2>Queue snapshot</h2>
            <Link to="/queue" className="text-button">
              See all cases →
            </Link>
          </div>
          <div className="summary-list">
            {stats.activeCases.slice(0, 5).map((caseRecord) => (
              <Link key={caseRecord.id} to={`/case/${caseRecord.id}`} className="summary-row">
                <div>
                  <strong>{caseRecord.title}</strong>
                  <p>
                    {caseRecord.id} · reviewer {caseRecord.reviewer}
                  </p>
                </div>
                <span className={`state-pill state-${caseRecord.state}`}>{caseRecord.state}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2>Recent audit trail</h2>
          <Link to="/attestations" className="text-button">
            Open history →
          </Link>
        </div>
        {stats.recentAudit.length === 0 ? (
          <p className="empty-state">No actions recorded yet in this browser session.</p>
        ) : (
          <div className="summary-list">
            {stats.recentAudit.map((event) => (
              <div key={event.id} className="summary-row static">
                <div>
                  <strong>{event.kind}</strong>
                  <p>
                    {event.case_id} · {event.summary}
                  </p>
                </div>
                <span className="summary-date">{formatDate(event.happened_at)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}

function StatCard(props: {
  label: string;
  tone: "accent" | "neutral" | "ok" | "warn";
  value: number;
  href?: string;
  hint?: string;
}): JSX.Element {
  const body = (
    <>
      <span className="stat-value">{props.value}</span>
      <span className="stat-label">{props.label}</span>
      {props.hint && props.href ? <span className="stat-hint">{props.hint}</span> : null}
    </>
  );
  if (props.href !== undefined) {
    return (
      <Link to={props.href} className={`stat-card stat-card-link tone-${props.tone}`}>
        {body}
      </Link>
    );
  }
  return <div className={`stat-card tone-${props.tone}`}>{body}</div>;
}
