import type {
  CitationRequest,
  CitationResolution,
  EvidenceDocumentRecord,
  JsonValue,
  ResolvedCitation,
} from "../types.js";

function getValueAtPath(
  value: JsonValue | Record<string, JsonValue>,
  path: string,
): JsonValue | undefined {
  const segments = path.split(".").filter((segment) => segment.length > 0);
  let current: JsonValue | Record<string, JsonValue> | undefined = value;

  for (const segment of segments) {
    if (current === undefined || current === null) {
      return undefined;
    }

    if (Array.isArray(current)) {
      const index = Number(segment);
      if (!Number.isInteger(index)) {
        return undefined;
      }
      current = current[index];
      continue;
    }

    if (typeof current === "object") {
      current = current[segment];
      continue;
    }

    return undefined;
  }

  return current;
}

function resolveCitation(
  citation: CitationRequest,
  evidenceMap: ReadonlyMap<string, EvidenceDocumentRecord>,
): ResolvedCitation | null {
  const evidenceDocument = evidenceMap.get(citation.evidenceDocumentId);
  if (evidenceDocument === undefined) {
    return null;
  }

  const value = getValueAtPath(evidenceDocument.extractedFacts, citation.factPath);
  if (value === undefined) {
    return null;
  }

  return {
    ...citation,
    value,
  };
}

// Implements the deterministic citation threading contract from
// `docs/architecture.md` §6.1: claims carry explicit evidence ids, and missing
// evidence is surfaced instead of guessed.
export function resolveCitations(input: {
  claim: string;
  citations: CitationRequest[];
  evidenceDocuments: EvidenceDocumentRecord[];
}): CitationResolution {
  const evidenceMap = new Map(
    input.evidenceDocuments.map((document) => [document.id, document] as const),
  );
  const resolved: ResolvedCitation[] = [];
  const missing: CitationRequest[] = [];

  for (const citation of input.citations) {
    const resolvedCitation = resolveCitation(citation, evidenceMap);
    if (resolvedCitation === null) {
      missing.push(citation);
      continue;
    }

    resolved.push(resolvedCitation);
  }

  return {
    claim: input.claim,
    missing,
    resolved,
  };
}
