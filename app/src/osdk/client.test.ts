import { beforeEach, describe, expect, it } from "vitest";

import { client } from "./client.js";
import {
  ApproveFindingAction,
  AttestationDef,
  ComplianceCaseDef,
  FindingDef,
  PublishAttestationAction,
  RejectFindingAction,
  RequestEvidenceAction,
} from "./object-defs.js";

describe("yoca client actions", () => {
  beforeEach(() => {
    client.resetFixtureState();
  });

  it("publishes an attestation after approving a clean finding", async () => {
    const decision = await client.createReviewerDecision({
      comment: "Evidence pack is complete and consistent.",
      decision: "approved",
      finding_id: "FIND-001",
      reviewer: "demo.reviewer",
    });

    await client.applyAction(ApproveFindingAction, {
      case_id: "CASE-001",
      finding_id: "FIND-001",
      requested_by: "demo.reviewer",
      reviewer_decision_id: decision.id,
    });
    await client.applyAction(PublishAttestationAction, {
      case_id: "CASE-001",
      finding_ids: ["FIND-001"],
      requested_by: "demo.reviewer",
      reviewer_decision_id: decision.id,
      signed_by: "demo.reviewer",
    });

    const caseRecord = await client(ComplianceCaseDef).fetchOne("CASE-001");
    const attestations = await client(AttestationDef).where({ case_id: "CASE-001" }).fetchPage();

    expect(caseRecord.state).toBe("published");
    expect(attestations.data).toHaveLength(1);
    expect(attestations.data[0]?.finding_ids).toEqual(["FIND-001"]);
    expect(client.recentAuditEvents("CASE-001").map((event) => event.kind)).toEqual([
      "PublishAttestation",
      "ApproveFinding",
    ]);
  });

  it("records a rejected reviewer decision without publishing", async () => {
    const decision = await client.createReviewerDecision({
      comment: "The customer notice is still missing.",
      decision: "rejected",
      finding_id: "FIND-006",
      reviewer: "demo.reviewer",
    });

    await client.applyAction(RejectFindingAction, {
      case_id: "CASE-006",
      finding_id: "FIND-006",
      reason: "The customer notice is still missing.",
      requested_by: "demo.reviewer",
      reviewer_decision_id: decision.id,
    });

    const caseRecord = await client(ComplianceCaseDef).fetchOne("CASE-006");
    const attestations = await client(AttestationDef).where({ case_id: "CASE-006" }).fetchPage();

    expect(caseRecord.state).toBe("rejected");
    expect(attestations.data).toHaveLength(0);
    expect(client.recentAuditEvents("CASE-006")[0]?.kind).toBe("RejectFinding");
  });

  it("rejects evidence requests for artifacts outside the target control", async () => {
    await expect(
      client.applyAction(RequestEvidenceAction, {
        artifact_type: "signed_contract",
        case_id: "CASE-006",
        due_by: "2026-05-20T17:00:00Z",
        reason: "This should be blocked for the SLA control.",
        requested_by: "henry.kim",
      }),
    ).rejects.toThrow(
      "RequestEvidence is blocked because signed_contract is not a required artifact for this control.",
    );
  });

  it("rejects approval actions when the reviewer decision targets a different finding", async () => {
    const decision = await client.createReviewerDecision({
      comment: "Approved the clean case, not the SLA case.",
      decision: "approved",
      finding_id: "FIND-001",
      reviewer: "demo.reviewer",
    });

    await expect(
      client.applyAction(ApproveFindingAction, {
        case_id: "CASE-006",
        finding_id: "FIND-006",
        requested_by: "demo.reviewer",
        reviewer_decision_id: decision.id,
      }),
    ).rejects.toThrow(
      `ApproveFinding is blocked because reviewer decision ${decision.id} targets finding FIND-001, not FIND-006.`,
    );
  });

  it("rejects publication when the referenced reviewer decision is not approved", async () => {
    const decision = await client.createReviewerDecision({
      comment: "Do not publish this pack yet.",
      decision: "rejected",
      finding_id: "FIND-001",
      reviewer: "demo.reviewer",
    });

    await expect(
      client.applyAction(PublishAttestationAction, {
        case_id: "CASE-001",
        finding_ids: ["FIND-001"],
        requested_by: "demo.reviewer",
        reviewer_decision_id: decision.id,
        signed_by: "demo.reviewer",
      }),
    ).rejects.toThrow(
      `PublishAttestation is blocked because reviewer decision ${decision.id} is rejected.`,
    );
  });

  it("rejects reviewer decisions without a reviewer identity", async () => {
    await expect(
      client.createReviewerDecision({
        comment: "Anonymous approvals should never land in the audit trail.",
        decision: "approved",
        finding_id: "FIND-001",
        reviewer: "   ",
      }),
    ).rejects.toThrow("ReviewerDecision requires a non-empty reviewer.");
  });

  // Phase 9.4: the dev-server bridge writes its redraft payload through
  // `replaceFindingDraft`. The test pins the in-place mutation contract: the
  // fixture finding is updated, not replaced, so consumers holding the old
  // reference still observe the new fields.
  it("overwrites a finding draft via replaceFindingDraft without minting a new id", async () => {
    const before = await client(FindingDef).fetchOne("FIND-001");
    const updated = client.replaceFindingDraft({
      citations: ["EVID-001"],
      claim: "Redrafted by the model with a single citation.",
      confidence: "supported",
      conflicts: ["redraft_review_required"],
      finding_id: "FIND-001",
      missing_evidence: [],
    });
    const after = await client(FindingDef).fetchOne("FIND-001");

    expect(updated.id).toBe("FIND-001");
    expect(after.claim).toBe("Redrafted by the model with a single citation.");
    expect(after.citations).toEqual(["EVID-001"]);
    expect(after.conflicts).toEqual(["redraft_review_required"]);
    expect(after.missing_evidence).toEqual([]);
    expect(before.id).toBe(after.id);
  });
});
