import { describe, expect, it } from "vitest";

import {
  checkApproveFinding,
  checkCreateRemediationTask,
  checkPublishAttestation,
  checkRejectFinding,
  checkRequestEvidence,
} from "./check.js";

describe("checkPublishAttestation", () => {
  it("blocks publication when any finding still has missing evidence", () => {
    const decision = checkPublishAttestation([
      { conflicts: [], id: "F-1", missingEvidence: [] },
      { conflicts: [], id: "F-2", missingEvidence: ["signed_contract"] },
    ]);

    expect(decision).toEqual({
      allow: false,
      reason:
        "PublishAttestation is blocked because F-2 still has missing evidence: signed_contract",
    });
  });

  it("allows publication when every finding has a complete evidence set", () => {
    expect(
      checkPublishAttestation([
        { conflicts: [], id: "F-1", missingEvidence: [] },
        { conflicts: ["ownership_notes_conflict"], id: "F-2", missingEvidence: [] },
      ]),
    ).toEqual({ allow: true });
  });
});

describe("checkCreateRemediationTask", () => {
  it("requires a conflict before remediation can be created", () => {
    expect(checkCreateRemediationTask({ conflicts: [], id: "F-1", missingEvidence: [] })).toEqual({
      allow: false,
      reason: "CreateRemediationTask requires at least one finding conflict.",
    });
  });

  it("allows remediation when a finding has conflicts", () => {
    expect(
      checkCreateRemediationTask({
        conflicts: ["approval_authority_below_threshold"],
        id: "F-2",
        missingEvidence: [],
      }),
    ).toEqual({ allow: true });
  });
});

describe("checkRequestEvidence", () => {
  it("rejects artifacts that are not required for the control", () => {
    expect(
      checkRequestEvidence(["request_ticket", "approval_thread"], "customer_notification"),
    ).toEqual({
      allow: false,
      reason:
        "RequestEvidence is blocked because customer_notification is not a required artifact for this control.",
    });
  });

  it("allows requests for artifacts that are required", () => {
    expect(checkRequestEvidence(["request_ticket", "approval_thread"], "approval_thread")).toEqual({
      allow: true,
    });
  });
});

describe("checkApproveFinding", () => {
  it("requires an approved reviewer decision", () => {
    expect(checkApproveFinding({ decision: "rejected", id: "DEC-1" })).toEqual({
      allow: false,
      reason: "ApproveFinding is blocked because reviewer decision DEC-1 is rejected.",
    });
  });

  it("allows an approved reviewer decision", () => {
    expect(checkApproveFinding({ decision: "approved", id: "DEC-2" })).toEqual({
      allow: true,
    });
  });
});

describe("checkRejectFinding", () => {
  it("requires a rejected reviewer decision", () => {
    expect(checkRejectFinding({ decision: "approved", id: "DEC-1" })).toEqual({
      allow: false,
      reason: "RejectFinding is blocked because reviewer decision DEC-1 is approved.",
    });
  });

  it("allows a rejected reviewer decision", () => {
    expect(checkRejectFinding({ decision: "rejected", id: "DEC-2" })).toEqual({
      allow: true,
    });
  });
});
