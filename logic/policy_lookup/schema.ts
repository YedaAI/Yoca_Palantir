// Schema contract for `logic/policy_lookup`, the public repo's deterministic
// clause-id + keyword retrieval layer from `docs/architecture.md` §7.
export interface PolicyPassage {
  clause_id: string;
  snippet_offset: number;
  text: string;
}

export interface PolicyLookupOutput {
  control_requirement_id: string;
  policy_passages: PolicyPassage[];
  retrieval_rule: string;
}

export type ValidationResult<T> = { error: string; ok: false } | { ok: true; value: T };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validatePassage(value: unknown, index: number): ValidationResult<PolicyPassage> {
  if (!isObject(value)) {
    return { error: `policy_passages[${String(index)}] must be an object`, ok: false };
  }
  const { clause_id, snippet_offset, text } = value;
  if (typeof clause_id !== "string" || clause_id.length === 0) {
    return {
      error: `policy_passages[${String(index)}].clause_id must be a non-empty string`,
      ok: false,
    };
  }
  if (typeof text !== "string" || text.length === 0) {
    return {
      error: `policy_passages[${String(index)}].text must be a non-empty string`,
      ok: false,
    };
  }
  if (
    typeof snippet_offset !== "number" ||
    !Number.isInteger(snippet_offset) ||
    snippet_offset < 0
  ) {
    return {
      error: `policy_passages[${String(index)}].snippet_offset must be a non-negative integer`,
      ok: false,
    };
  }
  return { ok: true, value: { clause_id, snippet_offset, text } };
}

export function validatePolicyLookupOutput(value: unknown): ValidationResult<PolicyLookupOutput> {
  if (!isObject(value)) {
    return { error: "expected an object", ok: false };
  }
  const { control_requirement_id, policy_passages, retrieval_rule } = value;

  if (typeof control_requirement_id !== "string" || control_requirement_id.length === 0) {
    return { error: "control_requirement_id must be a non-empty string", ok: false };
  }
  if (typeof retrieval_rule !== "string" || retrieval_rule.length === 0) {
    return { error: "retrieval_rule must be a non-empty string", ok: false };
  }
  if (!Array.isArray(policy_passages)) {
    return { error: "policy_passages must be an array", ok: false };
  }
  const validated: PolicyPassage[] = [];
  for (let index = 0; index < policy_passages.length; index += 1) {
    const result = validatePassage(policy_passages[index], index);
    if (!result.ok) {
      return result;
    }
    validated.push(result.value);
  }
  return {
    ok: true,
    value: { control_requirement_id, policy_passages: validated, retrieval_rule },
  };
}
