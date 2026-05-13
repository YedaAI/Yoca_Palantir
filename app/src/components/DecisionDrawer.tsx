import { useState } from "react";

import { client } from "../osdk/client.js";
import {
  ApproveFindingAction,
  CreateRemediationTaskAction,
  PublishAttestationAction,
  RejectFindingAction,
} from "../osdk/object-defs.js";
import type { ComplianceCase, Finding } from "../osdk/types.js";

const DEFAULT_REVIEWER = "demo.reviewer";

export function DecisionDrawer(props: {
  caseRecord: ComplianceCase;
  finding: Finding;
  onApplied: () => void;
  onClose: () => void;
}): JSX.Element {
  const [reviewer, setReviewer] = useState(DEFAULT_REVIEWER);
  const [comment, setComment] = useState("");
  const [remediationOwner, setRemediationOwner] = useState(props.caseRecord.reviewer);
  const [remediationSummary, setRemediationSummary] = useState(
    props.finding.conflicts[0] ?? "Resolve conflicting evidence before publication.",
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canApprove = props.finding.missing_evidence.length === 0;
  const needsRemediation = props.finding.conflicts.length > 0;
  const autoPublishes = canApprove && !needsRemediation;

  async function rejectFinding(): Promise<void> {
    setSubmitting(true);
    setError(null);

    try {
      const decision = await client.createReviewerDecision({
        comment,
        decision: "rejected",
        finding_id: props.finding.id,
        reviewer,
      });
      await client.applyAction(RejectFindingAction, {
        case_id: props.caseRecord.id,
        finding_id: props.finding.id,
        reason: comment,
        requested_by: reviewer,
        reviewer_decision_id: decision.id,
      });
      props.onApplied();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : String(caughtError));
    } finally {
      setSubmitting(false);
    }
  }

  async function approveFinding(): Promise<void> {
    setSubmitting(true);
    setError(null);

    try {
      const decision = await client.createReviewerDecision({
        comment,
        decision: "approved",
        finding_id: props.finding.id,
        reviewer,
      });
      await client.applyAction(ApproveFindingAction, {
        case_id: props.caseRecord.id,
        finding_id: props.finding.id,
        requested_by: reviewer,
        reviewer_decision_id: decision.id,
      });

      if (needsRemediation) {
        await client.applyAction(CreateRemediationTaskAction, {
          case_id: props.caseRecord.id,
          finding_id: props.finding.id,
          owner: remediationOwner,
          requested_by: reviewer,
          reviewer_decision_id: decision.id,
          task_summary: remediationSummary,
        });
      }

      if (autoPublishes) {
        await client.applyAction(PublishAttestationAction, {
          case_id: props.caseRecord.id,
          finding_ids: [props.finding.id],
          requested_by: reviewer,
          reviewer_decision_id: decision.id,
          signed_by: reviewer,
        });
      }

      props.onApplied();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : String(caughtError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="drawer-backdrop" onClick={props.onClose}>
      <aside
        className="drawer"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="drawer-header">
          <div>
            <p className="eyebrow">Reviewer sign-off</p>
            <h2>{props.caseRecord.id}</h2>
          </div>
          <button type="button" className="icon-button" onClick={props.onClose} aria-label="Close">
            ×
          </button>
        </div>

        <label className="field">
          <span>Reviewer</span>
          <input
            value={reviewer}
            onChange={(event) => setReviewer(event.target.value)}
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span>Comment</span>
          <textarea
            rows={4}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Decision notes for the audit trail."
          />
        </label>

        {needsRemediation ? (
          <div className="subpanel">
            <h3>Conflict follow-up</h3>
            <p className="panel-note">
              This finding has conflicts, so approving it also opens a remediation task instead of
              auto-publishing an attestation.
            </p>
            <label className="field">
              <span>Owner</span>
              <input
                value={remediationOwner}
                onChange={(event) => setRemediationOwner(event.target.value)}
                spellCheck={false}
              />
            </label>
            <label className="field">
              <span>Task summary</span>
              <textarea
                rows={3}
                value={remediationSummary}
                onChange={(event) => setRemediationSummary(event.target.value)}
              />
            </label>
          </div>
        ) : null}

        <div className="drawer-status">
          <p className={canApprove ? "panel-note" : "panel-note note-warn"}>
            {autoPublishes
              ? "Approving will publish an attestation immediately."
              : canApprove
                ? "Approving will record the decision and keep the case in approved state until conflicts are resolved."
                : "Approving is disabled until missing evidence is resolved."}
          </p>
        </div>

        {error !== null ? <p className="error-banner">{error}</p> : null}

        <div className="drawer-actions">
          <button
            type="button"
            className="ghost-button"
            onClick={() => void rejectFinding()}
            disabled={submitting || reviewer.trim().length === 0 || comment.trim().length === 0}
          >
            Reject finding
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={() => void approveFinding()}
            disabled={
              submitting ||
              !canApprove ||
              reviewer.trim().length === 0 ||
              (needsRemediation &&
                (remediationOwner.trim().length === 0 || remediationSummary.trim().length === 0))
            }
          >
            {submitting ? "Applying..." : autoPublishes ? "Approve and publish" : "Approve finding"}
          </button>
        </div>
      </aside>
    </div>
  );
}
