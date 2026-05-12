import { describe, expect, it } from "vitest";

import type { BuildAttestationInput } from "../types.js";
import { buildAttestation } from "./build.js";

describe("buildAttestation", () => {
  it("builds the typed attestation payload from approved findings", () => {
    const attestation = buildAttestation({
      caseId: "CASE-001",
      findingIds: ["FIND-001", "FIND-002"],
      id: "ATT-001",
      publishedAt: "2026-05-12T12:00:00Z",
      reviewerDecisionId: "RD-001",
      signedBy: "riley.chen",
    });

    expect(attestation).toEqual({
      caseId: "CASE-001",
      findingIds: ["FIND-001", "FIND-002"],
      id: "ATT-001",
      publishedAt: "2026-05-12T12:00:00Z",
      signedBy: "riley.chen",
    });
  });
});

const validInput: BuildAttestationInput = {
  caseId: "CASE-001",
  findingIds: ["FIND-001"],
  id: "ATT-002",
  publishedAt: "2026-05-12T12:05:00Z",
  reviewerDecisionId: "RD-002",
  signedBy: "samira.noor",
};

// `validInput` exists only to keep the compile-time assertions below adjacent
// to the builder contract they are testing.
void validInput;

// @ts-expect-error reviewerDecisionId is a required input contract.
const missingReviewerDecision: BuildAttestationInput = {
  caseId: "CASE-001",
  findingIds: ["FIND-003"],
  id: "ATT-003",
  publishedAt: "2026-05-12T12:10:00Z",
  signedBy: "owen.brooks",
};

const emptyFindingIds: BuildAttestationInput = {
  caseId: "CASE-001",
  // @ts-expect-error findingIds must be a non-empty tuple, not an empty array literal.
  findingIds: [],
  id: "ATT-004",
  publishedAt: "2026-05-12T12:15:00Z",
  reviewerDecisionId: "RD-004",
  signedBy: "maya.fernandez",
};

void missingReviewerDecision;
void emptyFindingIds;
