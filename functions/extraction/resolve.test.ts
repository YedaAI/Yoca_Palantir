import { describe, expect, it } from "vitest";

import { resolveCitations } from "./resolve.js";

describe("resolveCitations", () => {
  it("returns all requested citations when every fact is present", () => {
    const resolution = resolveCitations({
      citations: [
        { evidenceDocumentId: "E-1", factPath: "summary" },
        { evidenceDocumentId: "E-2", factPath: "bodyLines.0" },
      ],
      claim: "The case includes a request ticket and an approval email.",
      evidenceDocuments: [
        { extractedFacts: { summary: "Request ticket present" }, id: "E-1" },
        { extractedFacts: { bodyLines: ["Approval email present"] }, id: "E-2" },
      ],
    });

    expect(resolution.missing).toEqual([]);
    expect(resolution.resolved).toEqual([
      { evidenceDocumentId: "E-1", factPath: "summary", value: "Request ticket present" },
      { evidenceDocumentId: "E-2", factPath: "bodyLines.0", value: "Approval email present" },
    ]);
  });

  it("marks only the unresolved references as missing in the partial case", () => {
    const resolution = resolveCitations({
      citations: [
        { evidenceDocumentId: "E-1", factPath: "details.customer" },
        { evidenceDocumentId: "E-2", factPath: "details.signer" },
      ],
      claim: "One supporting field is present and one is absent.",
      evidenceDocuments: [
        { extractedFacts: { details: { customer: "North Harbor Mutual" } }, id: "E-1" },
      ],
    });

    expect(resolution.resolved).toEqual([
      { evidenceDocumentId: "E-1", factPath: "details.customer", value: "North Harbor Mutual" },
    ]);
    expect(resolution.missing).toEqual([{ evidenceDocumentId: "E-2", factPath: "details.signer" }]);
  });

  it("returns every request as missing when nothing resolves", () => {
    const resolution = resolveCitations({
      citations: [
        { evidenceDocumentId: "E-9", factPath: "summary" },
        { evidenceDocumentId: "E-10", factPath: "bodyLines.0" },
      ],
      claim: "The claim is unsupported by the provided evidence ids.",
      evidenceDocuments: [],
    });

    expect(resolution.resolved).toEqual([]);
    expect(resolution.missing).toEqual([
      { evidenceDocumentId: "E-9", factPath: "summary" },
      { evidenceDocumentId: "E-10", factPath: "bodyLines.0" },
    ]);
  });
});
