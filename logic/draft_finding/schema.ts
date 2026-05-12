type NonEmptyArray<T> = readonly [T, ...T[]];

// Schema contract for `logic/draft_finding`, the orchestrator flow described
// in `docs/architecture.md` §5.2 and guarded by the citation invariant in §6.1.
export type DraftFindingOutput =
  | {
      case_id: string;
      citations: NonEmptyArray<string>;
      claim: string;
      confidence: "supported" | "mixed";
      conflicts: string[];
      missing_evidence: string[];
    }
  | {
      case_id: string;
      citations: [];
      claim: "";
      confidence: "insufficient evidence";
      conflicts: string[];
      missing_evidence: NonEmptyArray<string>;
    };

export type ValidationResult<T> = { error: string; ok: false } | { ok: true; value: T };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

// Hand-rolled validator instead of zod: the project keeps runtime deps minimal,
// and the schema is small enough to inline. The two-branch invariant from
// `docs/architecture.md` §6.1 (citations non-empty ⇔ claim non-empty) is the
// most important contract the model can violate; this validator pins it.
export function validateDraftFindingOutput(value: unknown): ValidationResult<DraftFindingOutput> {
  if (!isObject(value)) {
    return { error: "expected an object", ok: false };
  }

  const { case_id, citations, claim, confidence, conflicts, missing_evidence } = value;

  if (typeof case_id !== "string" || case_id.length === 0) {
    return { error: "case_id must be a non-empty string", ok: false };
  }

  if (!isStringArray(citations)) {
    return { error: "citations must be a string array", ok: false };
  }

  if (typeof claim !== "string") {
    return { error: "claim must be a string", ok: false };
  }

  if (!isStringArray(conflicts)) {
    return { error: "conflicts must be a string array", ok: false };
  }

  if (!isStringArray(missing_evidence)) {
    return { error: "missing_evidence must be a string array", ok: false };
  }

  if (confidence === "insufficient evidence") {
    if (citations.length !== 0) {
      return { error: "insufficient evidence requires citations = []", ok: false };
    }
    if (claim !== "") {
      return { error: 'insufficient evidence requires claim = ""', ok: false };
    }
    if (missing_evidence.length === 0) {
      return { error: "insufficient evidence requires non-empty missing_evidence", ok: false };
    }
    return {
      ok: true,
      value: {
        case_id,
        citations: [],
        claim: "",
        confidence,
        conflicts,
        missing_evidence: missing_evidence as unknown as NonEmptyArray<string>,
      },
    };
  }

  if (confidence !== "supported" && confidence !== "mixed") {
    return {
      error: `confidence must be supported | mixed | "insufficient evidence", got ${JSON.stringify(confidence)}`,
      ok: false,
    };
  }

  if (citations.length === 0) {
    return { error: "supported/mixed branch requires non-empty citations", ok: false };
  }

  return {
    ok: true,
    value: {
      case_id,
      citations: citations as unknown as NonEmptyArray<string>,
      claim,
      confidence,
      conflicts,
      missing_evidence,
    },
  };
}
