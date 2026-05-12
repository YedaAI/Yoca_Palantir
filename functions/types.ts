export type JsonPrimitive = boolean | null | number | string;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type SourceType = "ticket" | "email" | "pdf-stub";

export type ExtractedFacts = Record<string, JsonValue>;

export type SanitizedModelInput = {
  systemPrompt: string;
  userData: string;
};

export type ParsedEvidenceDocument = {
  caseId: string;
  extractedFacts: ExtractedFacts;
  modelInput: SanitizedModelInput;
  rawText: string;
  sourceRef: string;
  sourceType: SourceType;
};

export type EvidenceDocumentRecord = {
  extractedFacts: ExtractedFacts;
  id: string;
};

export type CitationRequest = {
  evidenceDocumentId: string;
  factPath: string;
};

export type ResolvedCitation = CitationRequest & {
  value: JsonValue;
};

export type CitationResolution = {
  claim: string;
  missing: CitationRequest[];
  resolved: ResolvedCitation[];
};

export type RuleDecision = { allow: true } | { allow: false; reason: string };

export type FindingRecord = {
  conflicts: string[];
  id: string;
  missingEvidence: string[];
};

export type ReviewerDecisionRecord = {
  decision: "approved" | "rejected";
  id: string;
};

export type NonEmptyArray<T> = readonly [T, ...T[]];

export type Attestation = {
  caseId: string;
  findingIds: NonEmptyArray<string>;
  id: string;
  publishedAt: string;
  signedBy: string;
};

export type BuildAttestationInput = {
  caseId: string;
  findingIds: NonEmptyArray<string>;
  id: string;
  publishedAt: string;
  reviewerDecisionId: string;
  signedBy: string;
};
