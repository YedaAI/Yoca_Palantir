import type { Attestation, BuildAttestationInput } from "../types.js";

// Enforces the publish invariant from `docs/architecture.md` §6.1: the public
// attestation shape stays simple, but callers must provide both a reviewer
// decision id and a non-empty finding-id tuple before this builder will compile.
export function buildAttestation(input: BuildAttestationInput): Attestation {
  if (input.findingIds.length === 0) {
    throw new Error("Attestations require at least one approved finding id.");
  }

  return {
    caseId: input.caseId,
    findingIds: [...input.findingIds] as typeof input.findingIds,
    id: input.id,
    publishedAt: input.publishedAt,
    signedBy: input.signedBy,
  };
}
