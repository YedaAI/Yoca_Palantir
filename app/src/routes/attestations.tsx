import { client } from "../osdk/client.js";
import { AttestationDef, ComplianceCaseDef } from "../osdk/object-defs.js";
import { useOsdkQuery } from "../osdk/useOsdkQuery.js";
import { formatDate } from "../lib/format.js";

export function Attestations(): JSX.Element {
  const query = useOsdkQuery(async () => {
    const [attestationsPage, casesPage] = await Promise.all([
      client(AttestationDef).fetchPage(),
      client(ComplianceCaseDef).fetchPage(),
    ]);

    const caseById = new Map(casesPage.data.map((caseRecord) => [caseRecord.id, caseRecord]));

    return {
      attestations: attestationsPage.data.sort((left, right) =>
        right.published_at.localeCompare(left.published_at),
      ),
      caseById,
      recentAudit: client.recentAuditEvents(),
    };
  }, []);

  if (query.status === "error") {
    return <p className="error-banner">{query.error.message}</p>;
  }

  if (query.status === "loading") {
    return <p className="empty-state">Loading attestation history...</p>;
  }

  return (
    <section className="stack-lg">
      <section className="detail-hero detail-hero-compact">
        <div>
          <p className="eyebrow">Published output</p>
          <h2>Attestation and audit history</h2>
          <p className="dimmed-copy">
            This is the reviewer-facing record of what was signed, when it was signed, and which
            user action moved the case forward.
          </p>
        </div>
        <div className="detail-hero-side detail-hero-side-inline">
          <span className="count-pill">{query.data.attestations.length} published</span>
          <span className="count-pill">{query.data.recentAudit.length} audit events</span>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Published output</p>
            <h2>Attestation history</h2>
          </div>
          <span className="count-pill">{query.data.attestations.length} published</span>
        </div>

        {query.data.attestations.length === 0 ? (
          <p className="empty-state">
            No attestations published yet. Approve a clean finding from the queue to create one.
          </p>
        ) : (
          <div className="attestation-grid">
            {query.data.attestations.map((attestation) => {
              const caseRecord = query.data.caseById.get(attestation.case_id);

              return (
                <article key={attestation.id} className="attestation-card">
                  <p className="eyebrow">{attestation.id}</p>
                  <h3>{caseRecord?.title ?? attestation.case_id}</h3>
                  <p>
                    Signed by {attestation.signed_by} on {formatDate(attestation.published_at)}
                  </p>
                  <p className="dimmed-copy">
                    Included findings: {attestation.finding_ids.join(", ")}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>Chronological audit</h2>
          <span className="count-pill">{query.data.recentAudit.length} event(s)</span>
        </div>
        {query.data.recentAudit.length === 0 ? (
          <p className="empty-state">
            The audit trail is empty until a reviewer records an action.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Case</th>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {query.data.recentAudit.map((event) => (
                  <tr key={event.id}>
                    <td>{formatDate(event.happened_at)}</td>
                    <td>{event.case_id}</td>
                    <td>{event.kind}</td>
                    <td>{event.actor}</td>
                    <td>{event.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
