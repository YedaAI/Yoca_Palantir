import { Link, useSearchParams } from "react-router-dom";

import { client } from "../osdk/client.js";
import { ComplianceCaseDef, ControlRequirementDef, FindingDef } from "../osdk/object-defs.js";
import { useOsdkQuery } from "../osdk/useOsdkQuery.js";
import { formatDate } from "../lib/format.js";

export function Queue(): JSX.Element {
  const [searchParams] = useSearchParams();
  const controlFilter = searchParams.get("control");
  const confidenceFilter = searchParams.get("confidence");
  const missingOnly = searchParams.get("missing") === "1";
  const conflictsOnly = searchParams.get("conflicts") === "1";
  const hasFilter =
    controlFilter !== null || confidenceFilter !== null || missingOnly || conflictsOnly;

  const query = useOsdkQuery(async () => {
    const [casesPage, controlsPage, findingsPage] = await Promise.all([
      client(ComplianceCaseDef).fetchPage(),
      client(ControlRequirementDef).fetchPage(),
      client(FindingDef).fetchPage(),
    ]);

    const controlById = new Map(controlsPage.data.map((control) => [control.id, control]));
    const findingByCaseId = new Map(findingsPage.data.map((finding) => [finding.case_id, finding]));

    const allRows = casesPage.data
      .filter((caseRecord) => caseRecord.state !== "published")
      .sort((left, right) => right.opened_at.localeCompare(left.opened_at))
      .map((caseRecord) => ({
        caseRecord,
        control: controlById.get(caseRecord.control_requirement_id) ?? null,
        finding: findingByCaseId.get(caseRecord.id) ?? null,
      }));

    const rows = allRows.filter(({ caseRecord, finding }) => {
      if (controlFilter !== null && caseRecord.control_requirement_id !== controlFilter) {
        return false;
      }
      if (confidenceFilter !== null && finding?.confidence !== confidenceFilter) {
        return false;
      }
      if (missingOnly && (finding?.missing_evidence.length ?? 0) === 0) {
        return false;
      }
      if (conflictsOnly && (finding?.conflicts.length ?? 0) === 0) {
        return false;
      }
      return true;
    });

    return {
      openCount: rows.length,
      totalOpenCount: allRows.length,
      readyCount: rows.filter(({ finding }) => finding?.confidence === "supported").length,
      rows,
      waitingCount: rows.filter(({ finding }) => (finding?.missing_evidence.length ?? 0) > 0)
        .length,
    };
  }, [controlFilter, confidenceFilter, missingOnly, conflictsOnly]);

  if (query.status === "error") {
    return <p className="error-banner">{query.error.message}</p>;
  }

  if (query.status === "loading") {
    return <p className="empty-state">Loading the active queue...</p>;
  }

  const filterChips: { label: string }[] = [];
  if (controlFilter !== null) filterChips.push({ label: `Control: ${controlFilter}` });
  if (confidenceFilter !== null) filterChips.push({ label: `Confidence: ${confidenceFilter}` });
  if (missingOnly) filterChips.push({ label: "Missing evidence" });
  if (conflictsOnly) filterChips.push({ label: "Has conflicts" });

  return (
    <section className="stack-lg">
      <section className="detail-hero detail-hero-compact">
        <div>
          <p className="eyebrow">Active review queue</p>
          <h2>Open compliance cases</h2>
          <p className="dimmed-copy">
            Prioritize evidence gaps, approve clean packs, and keep the publish decision inside a
            reviewer-owned workflow.
          </p>
        </div>
        <div className="detail-hero-side detail-hero-side-inline">
          <span className="count-pill">
            {query.data.openCount}
            {hasFilter ? ` of ${query.data.totalOpenCount}` : ""} open
          </span>
          <span className="confidence-pill confidence-supported">
            {query.data.readyCount} ready to publish
          </span>
          <span className="confidence-pill confidence-insufficient-evidence">
            {query.data.waitingCount} waiting on evidence
          </span>
        </div>
      </section>

      {hasFilter ? (
        <div className="filter-bar">
          <span className="filter-bar-label">Filtered by</span>
          {filterChips.map((chip) => (
            <span key={chip.label} className="filter-chip">
              {chip.label}
            </span>
          ))}
          <Link to="/queue" className="text-button">
            Clear filters
          </Link>
        </div>
      ) : null}

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Active review queue</p>
            <h2>Compliance cases</h2>
          </div>
          <span className="count-pill">{query.data.openCount} open</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Case</th>
                <th>Control</th>
                <th>Opened</th>
                <th>Reviewer</th>
                <th>Finding</th>
                <th>State</th>
              </tr>
            </thead>
            <tbody>
              {query.data.rows.map(({ caseRecord, control, finding }) => (
                <tr key={caseRecord.id}>
                  <td>
                    <Link to={`/case/${caseRecord.id}`} className="table-link">
                      <strong>{caseRecord.title}</strong>
                      <span>{caseRecord.id}</span>
                    </Link>
                  </td>
                  <td>
                    <div className="table-stack">
                      <strong>{caseRecord.control_requirement_id}</strong>
                      <span>{control?.description ?? "Control missing"}</span>
                    </div>
                  </td>
                  <td>{formatDate(caseRecord.opened_at)}</td>
                  <td>{caseRecord.reviewer}</td>
                  <td>
                    {finding === null ? (
                      <span className="empty-inline">No draft</span>
                    ) : (
                      <span
                        className={`confidence-pill confidence-${finding.confidence.replaceAll(" ", "-")}`}
                      >
                        {finding.confidence}
                      </span>
                    )}
                  </td>
                  <td>
                    <span className={`state-pill state-${caseRecord.state}`}>
                      {caseRecord.state}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
