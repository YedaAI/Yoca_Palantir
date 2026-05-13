import type { Attestation, BuildAttestationInput } from "../types.js";

// Keep the public attestation shape simple, but require a non-empty
// finding-id tuple before this builder will compile.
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
