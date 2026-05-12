import type { FindingRecord, ReviewerDecisionRecord, RuleDecision } from "../types.js";

function deny(reason: string): RuleDecision {
  return { allow: false, reason };
}

// Implements `docs/architecture.md` §5.3 layer 3 for the publish path:
// findings with unresolved evidence gaps cannot be promoted to an attestation.
export function checkPublishAttestation(findings: FindingRecord[]): RuleDecision {
  const blockedFinding = findings.find((finding) => finding.missingEvidence.length > 0);
  if (blockedFinding !== undefined) {
    return deny(
      `PublishAttestation is blocked because ${blockedFinding.id} still has missing evidence: ${blockedFinding.missingEvidence.join(", ")}`,
    );
  }

  return { allow: true };
}

// Mirrors the remediation invariant in `docs/architecture.md` §5.3 and §6.2:
// remediation only exists when a finding has explicit conflicts to work.
export function checkCreateRemediationTask(finding: FindingRecord): RuleDecision {
  if (finding.conflicts.length === 0) {
    return deny("CreateRemediationTask requires at least one finding conflict.");
  }

  return { allow: true };
}

// Mirrors the request-evidence action contract from `ontology/actions.md`:
// analysts and reviewers can only request artifacts the target control
// actually requires, which keeps audit rows grounded in the ontology.
export function checkRequestEvidence(
  requiredArtifacts: readonly string[],
  artifactType: string,
): RuleDecision {
  if (!requiredArtifacts.includes(artifactType)) {
    return deny(
      `RequestEvidence is blocked because ${artifactType} is not a required artifact for this control.`,
    );
  }

  return { allow: true };
}

// Reviewer approval is only valid when the referenced decision row already
// exists and explicitly says "approved", matching `ontology/actions.md`.
export function checkApproveFinding(decision: ReviewerDecisionRecord): RuleDecision {
  if (decision.decision !== "approved") {
    return deny(
      `ApproveFinding is blocked because reviewer decision ${decision.id} is ${decision.decision}.`,
    );
  }

  return { allow: true };
}

// Same audit invariant for the reject path: the action only executes when the
// decision row already records a rejection.
export function checkRejectFinding(decision: ReviewerDecisionRecord): RuleDecision {
  if (decision.decision !== "rejected") {
    return deny(
      `RejectFinding is blocked because reviewer decision ${decision.id} is ${decision.decision}.`,
    );
  }

  return { allow: true };
}
