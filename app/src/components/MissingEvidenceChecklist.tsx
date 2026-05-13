import type { ArtifactType, EvidenceDocument } from "../osdk/types.js";
import { formatLabel } from "../lib/format.js";

export function MissingEvidenceChecklist(props: {
  evidence: EvidenceDocument[];
  missingEvidence: ArtifactType[];
  onRequestEvidence: (artifactType: ArtifactType) => void;
  requiredArtifacts: ArtifactType[];
}): JSX.Element {
  const presentArtifacts = new Set(props.evidence.map((document) => document.artifact_type));
  const missingSet = new Set(props.missingEvidence);

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Evidence checklist</h2>
        <span className="count-pill">{props.requiredArtifacts.length} required</span>
      </div>

      <div className="checklist">
        {props.requiredArtifacts.map((artifactType) => {
          const present = presentArtifacts.has(artifactType);
          const missing = missingSet.has(artifactType);

          return (
            <div
              key={artifactType}
              className={
                missing
                  ? "checklist-item checklist-item-missing"
                  : "checklist-item checklist-item-present"
              }
            >
              <div>
                <strong>{formatLabel(artifactType)}</strong>
                <p>
                  {present
                    ? "Artifact attached to the case."
                    : "Artifact still missing from the pack."}
                </p>
              </div>
              <div className="checklist-actions">
                <span className={present ? "status-dot status-ok" : "status-dot status-warn"} />
                {!present ? (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => props.onRequestEvidence(artifactType)}
                  >
                    Request evidence
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
