import type { ReactNode } from "react";

import type { JsonValue, EvidenceDocument } from "../osdk/types.js";
import { formatDate, formatLabel } from "../lib/format.js";

export function EvidenceViewer(props: {
  evidence: EvidenceDocument[];
  onSelect: (evidenceId: string) => void;
  selectedEvidenceId: string | null;
}): JSX.Element {
  const selected =
    props.evidence.find((document) => document.id === props.selectedEvidenceId) ??
    props.evidence[0] ??
    null;

  if (props.evidence.length === 0) {
    return (
      <section className="panel">
        <div className="panel-header">
          <h2>Evidence</h2>
        </div>
        <p className="empty-state">No evidence has been attached to this case yet.</p>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Evidence</h2>
        <span className="count-pill">{props.evidence.length} artifact(s)</span>
      </div>

      <div className="evidence-layout">
        <aside className="evidence-list" aria-label="Evidence list">
          {props.evidence.map((document) => (
            <button
              key={document.id}
              type="button"
              className={
                document.id === selected?.id ? "evidence-list-item active" : "evidence-list-item"
              }
              onClick={() => props.onSelect(document.id)}
            >
              <span className="evidence-list-title">{formatLabel(document.artifact_type)}</span>
              <span className="evidence-list-meta">
                {document.id} · {document.source_type}
              </span>
              <span className="evidence-list-meta">{formatDate(document.uploaded_at)}</span>
            </button>
          ))}
        </aside>

        {selected !== null ? (
          <div className="evidence-detail">
            <div className="evidence-meta-grid">
              <MetaItem label="Artifact">{formatLabel(selected.artifact_type)}</MetaItem>
              <MetaItem label="Evidence ID">{selected.id}</MetaItem>
              <MetaItem label="Source ref">{selected.source_ref}</MetaItem>
              <MetaItem label="Uploaded">{formatDate(selected.uploaded_at)}</MetaItem>
            </div>

            <div className="evidence-columns">
              <div className="subpanel">
                <h3>Extracted facts</h3>
                <FactTree value={selected.extracted_facts} />
              </div>
              <div className="subpanel">
                <h3>Raw artifact</h3>
                <pre className="raw-artifact">{selected.raw_text}</pre>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function MetaItem(props: { children: ReactNode; label: string }): JSX.Element {
  return (
    <div className="meta-item">
      <span className="meta-label">{props.label}</span>
      <span className="meta-value">{props.children}</span>
    </div>
  );
}

function FactTree(props: { value: JsonValue | Record<string, JsonValue> }): JSX.Element {
  return <div className="fact-tree">{renderFactValue(props.value)}</div>;
}

function renderFactValue(value: JsonValue | Record<string, JsonValue>): JSX.Element {
  if (Array.isArray(value)) {
    return (
      <ul className="fact-list">
        {value.map((entry, index) => (
          <li key={index}>{renderFactValue(entry)}</li>
        ))}
      </ul>
    );
  }

  if (value !== null && typeof value === "object") {
    return (
      <dl className="fact-dl">
        {Object.entries(value).map(([key, entry]) => (
          <div key={key} className="fact-row">
            <dt>{key}</dt>
            <dd>{renderFactValue(entry)}</dd>
          </div>
        ))}
      </dl>
    );
  }

  return <span className="fact-leaf">{String(value)}</span>;
}
