// Schema contract for `logic/document_extract`, the first model-facing step
// after the deterministic extraction boundary described in
// `docs/architecture.md` §5.3.
export interface DocumentExtractOutput {
  case_id: string;
  extracted_facts: Record<string, unknown>;
  missing_fields: string[];
  sanitized_for_model: boolean;
  source_ref: string;
  source_type: "ticket" | "email" | "pdf-stub";
}

export type ValidationResult<T> = { error: string; ok: false } | { ok: true; value: T };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

const ALLOWED_SOURCE_TYPES: ReadonlySet<DocumentExtractOutput["source_type"]> = new Set([
  "ticket",
  "email",
  "pdf-stub",
]);

export function validateDocumentExtractOutput(
  value: unknown,
): ValidationResult<DocumentExtractOutput> {
  if (!isObject(value)) {
    return { error: "expected an object", ok: false };
  }
  const { case_id, extracted_facts, missing_fields, sanitized_for_model, source_ref, source_type } =
    value;

  if (typeof case_id !== "string" || case_id.length === 0) {
    return { error: "case_id must be a non-empty string", ok: false };
  }
  if (typeof source_ref !== "string" || source_ref.length === 0) {
    return { error: "source_ref must be a non-empty string", ok: false };
  }
  if (
    typeof source_type !== "string" ||
    !ALLOWED_SOURCE_TYPES.has(source_type as DocumentExtractOutput["source_type"])
  ) {
    return {
      error: `source_type must be one of ${[...ALLOWED_SOURCE_TYPES].join(" | ")}`,
      ok: false,
    };
  }
  if (!isObject(extracted_facts)) {
    return { error: "extracted_facts must be an object", ok: false };
  }
  if (!isStringArray(missing_fields)) {
    return { error: "missing_fields must be a string array", ok: false };
  }
  if (typeof sanitized_for_model !== "boolean") {
    return { error: "sanitized_for_model must be boolean", ok: false };
  }

  return {
    ok: true,
    value: {
      case_id,
      extracted_facts,
      missing_fields,
      sanitized_for_model,
      source_ref,
      source_type: source_type as DocumentExtractOutput["source_type"],
    },
  };
}
