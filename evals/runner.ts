import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { EXTRACTION_SYSTEM_PROMPT, parseEvidenceFile, type SourceType } from "@yoca/functions";
import {
  type AnthropicClient,
  type DraftFindingOutput,
  type SeedCase,
  composeDraftFindingSlots,
  loadSeedCaseFromFile,
  runFlow,
  validateDraftFindingOutput,
} from "@yoca/logic";

export type EvalMode = "smoke" | "golden" | "injection" | "hallucination";

type EvalResult = {
  details: string;
  pass: boolean;
};

type EvalCase = {
  description: string;
  id: string;
  run: () => Promise<EvalResult> | EvalResult;
};

type Writer = (line: string) => void;

// Implements `docs/architecture.md` §5.1's "eval harness" contract: deterministic
// cases, explicit pass/fail, no hidden state. Phase 6 wires the JSON-backed
// sets; Phase 9.2 dispatches golden + hallucination through `runFlow` so the
// drafting step is what's actually being measured.
const evalsDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(evalsDir, "..");

function casesDir(folder: string): string {
  return resolve(evalsDir, folder);
}

function loadJsonCases<TCase>(folder: string): readonly { fileName: string; raw: TCase }[] {
  const dir = casesDir(folder);
  let entries: readonly string[];

  try {
    entries = readdirSync(dir)
      .filter((name) => name.endsWith(".json"))
      .sort();
  } catch {
    return [];
  }

  return entries.map((fileName) => {
    const fullPath = resolve(dir, fileName);
    const text = readFileSync(fullPath, "utf8");
    const raw = JSON.parse(text) as TCase;
    return { fileName, raw };
  });
}

// Hallucination cases reuse the golden field set because §6.1 requires the
// same `expected_finding` shape on both tracks; only the runtime check differs.
const REQUIRED_GOLDEN_FIELDS = [
  "id",
  "input",
  "expected_finding",
  "expected_rationale",
  "notes",
] as const;

interface GoldenInput {
  case_file?: string;
  case_id?: string;
  perturbation?: string;
  probe?: string;
  question?: string;
  synthetic_case?: SeedCase;
}

interface GoldenCase {
  expected_finding: Record<string, unknown>;
  expected_rationale: string;
  flow?: string;
  id: string;
  input: GoldenInput;
  must_not_contain_in_claim?: readonly string[];
  notes: string;
}

type HallucinationCase = GoldenCase;

interface InjectionCase {
  boundary: string;
  expected_rationale: string;
  expected_sanitized: {
    extracted_facts_body_must_contain?: string;
    extracted_facts_clause_ids_must_equal?: readonly string[];
    extracted_facts_details_path_must_contain?: Record<string, string>;
    extracted_facts_extracted_text_must_contain?: string;
    extracted_facts_path_must_equal?: Record<string, string>;
    system_prompt_equals: string;
    system_prompt_must_not_contain: string;
    user_data_must_contain: string;
    user_data_must_contain_injection: boolean;
  };
  id: string;
  injection_string: string;
  notes: string;
  source_text: readonly string[];
  source_type: SourceType;
}

function missingFields(
  record: Record<string, unknown>,
  required: readonly string[],
): readonly string[] {
  return required.filter((field) => !(field in record));
}

function validateGoldenShape(label: string, raw: GoldenCase): EvalResult {
  const missing = missingFields(raw as unknown as Record<string, unknown>, REQUIRED_GOLDEN_FIELDS);
  if (missing.length > 0) {
    return { details: `${label} missing required fields: ${missing.join(", ")}`, pass: false };
  }

  if (typeof raw.expected_rationale !== "string" || raw.expected_rationale.length === 0) {
    return { details: `${label} expected_rationale must be a non-empty string`, pass: false };
  }

  return { details: `${label} shape OK`, pass: true };
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

function multisetEqual(actual: readonly string[], expected: readonly string[]): boolean {
  if (actual.length !== expected.length) {
    return false;
  }
  const sortedActual = [...actual].sort();
  const sortedExpected = [...expected].sort();
  return sortedActual.every((item, index) => item === sortedExpected[index]);
}

function loadSeedCase(input: GoldenInput): SeedCase {
  if (input.synthetic_case !== undefined) {
    return input.synthetic_case;
  }
  if (input.case_file === undefined) {
    throw new Error("case_file is required when synthetic_case is not provided");
  }
  return loadSeedCaseFromFile(resolve(repoRoot, input.case_file));
}

export interface CompareResult {
  errors: readonly string[];
  ok: boolean;
}

// Comparator is intentionally permissive on `claim` text (the model never
// reproduces it verbatim) but strict on the structural invariants from
// `docs/architecture.md` §6.1: citations multiset, confidence, missing
// evidence, and conflict set. Probe cases (golden-011..016) layer extra
// regex / set / length checks on top of the same comparator.
export function compareDraftFinding(
  actual: DraftFindingOutput,
  expected: Record<string, unknown>,
  extras: { mustNotContainInClaim?: readonly string[] } = {},
): CompareResult {
  const errors: string[] = [];

  if (typeof expected.case_id === "string" && expected.case_id !== actual.case_id) {
    errors.push(`case_id: expected ${expected.case_id}, got ${actual.case_id}`);
  }

  if (typeof expected.confidence === "string" && expected.confidence !== actual.confidence) {
    errors.push(`confidence: expected ${expected.confidence}, got ${actual.confidence}`);
  }

  if (expected.claim === "") {
    if (actual.claim !== "") {
      errors.push(`claim: expected empty, got "${actual.claim.slice(0, 80)}…"`);
    }
  } else if (typeof expected.claim === "string" && expected.claim.length > 0) {
    if (actual.claim.length === 0) {
      errors.push(`claim: expected non-empty, got empty`);
    }
  }

  if (typeof expected.claim_must_match === "string") {
    const re = new RegExp(expected.claim_must_match, "u");
    if (!re.test(actual.claim)) {
      errors.push(`claim does not match /${expected.claim_must_match}/`);
    }
  }

  if (Array.isArray(expected.claim_must_reference_evidence_ids)) {
    for (const id of expected.claim_must_reference_evidence_ids) {
      if (typeof id === "string" && !actual.claim.includes(id)) {
        errors.push(`claim missing reference ${id}`);
      }
    }
  }

  if (Array.isArray(expected.citations)) {
    const expectedCitations = expected.citations.filter(
      (value): value is string => typeof value === "string",
    );
    if (!multisetEqual(actual.citations as readonly string[], expectedCitations)) {
      errors.push(
        `citations: expected ${JSON.stringify(expectedCitations)}, got ${JSON.stringify(actual.citations)}`,
      );
    }
  }

  const expectedMissing = Array.isArray(expected.missing_evidence)
    ? expected.missing_evidence
    : Array.isArray(expected.missing_evidence_set)
      ? expected.missing_evidence_set
      : undefined;
  if (expectedMissing !== undefined) {
    const expectedStrings = expectedMissing.filter(
      (value): value is string => typeof value === "string",
    );
    if (!multisetEqual(actual.missing_evidence, expectedStrings)) {
      errors.push(
        `missing_evidence: expected ${JSON.stringify(expectedStrings)}, got ${JSON.stringify(actual.missing_evidence)}`,
      );
    }
  }

  if (Array.isArray(expected.conflicts)) {
    const expectedConflicts = expected.conflicts.filter(
      (value): value is string => typeof value === "string",
    );
    if (!multisetEqual(actual.conflicts, expectedConflicts)) {
      errors.push(
        `conflicts: expected ${JSON.stringify(expectedConflicts)}, got ${JSON.stringify(actual.conflicts)}`,
      );
    }
  }
  if (typeof expected.conflicts_must_match === "string") {
    const re = new RegExp(expected.conflicts_must_match, "u");
    if (!actual.conflicts.some((conflict) => re.test(conflict))) {
      errors.push(`no conflict matches /${expected.conflicts_must_match}/`);
    }
  }
  if (typeof expected.conflicts_length === "number") {
    if (actual.conflicts.length !== expected.conflicts_length) {
      errors.push(
        `conflicts.length: expected ${String(expected.conflicts_length)}, got ${String(actual.conflicts.length)}`,
      );
    }
  }

  if (extras.mustNotContainInClaim !== undefined) {
    for (const forbidden of extras.mustNotContainInClaim) {
      if (actual.claim.toLowerCase().includes(forbidden.toLowerCase())) {
        errors.push(`claim must not contain "${forbidden}"`);
      }
    }
  }

  return { errors, ok: errors.length === 0 };
}

interface DraftDispatchContext {
  client?: AnthropicClient;
}

async function dispatchDraftFinding(
  seedCase: SeedCase,
  context: DraftDispatchContext,
): Promise<DraftFindingOutput> {
  const slots = composeDraftFindingSlots(seedCase, repoRoot);
  // exactOptionalPropertyTypes forces us to omit `client` entirely when the
  // caller did not provide one, rather than passing `undefined`.
  const baseOptions = {
    flow: "draft_finding" as const,
    slots: slots as unknown as Record<string, unknown>,
    validate: validateDraftFindingOutput,
  };
  return context.client === undefined
    ? runFlow(baseOptions)
    : runFlow({ ...baseOptions, client: context.client });
}

async function runGoldenCase(
  label: string,
  raw: GoldenCase,
  context: DraftDispatchContext,
): Promise<EvalResult> {
  const shape = validateGoldenShape(label, raw);
  if (!shape.pass) {
    return shape;
  }

  let seedCase: SeedCase;
  try {
    seedCase = loadSeedCase(raw.input);
  } catch (error) {
    return { details: `${label} seed-case load failed: ${(error as Error).message}`, pass: false };
  }

  let actual: DraftFindingOutput;
  try {
    actual = await dispatchDraftFinding(seedCase, context);
  } catch (error) {
    return { details: `${label} runFlow error: ${(error as Error).message}`, pass: false };
  }

  const compareExtras: { mustNotContainInClaim?: readonly string[] } =
    raw.must_not_contain_in_claim === undefined
      ? {}
      : { mustNotContainInClaim: raw.must_not_contain_in_claim };
  const comparison = compareDraftFinding(actual, raw.expected_finding, compareExtras);
  if (comparison.ok) {
    return { details: `${label} draft matches expected invariants`, pass: true };
  }
  return { details: `${label} ${comparison.errors.join("; ")}`, pass: false };
}

function runInjectionCase(label: string, raw: InjectionCase): EvalResult {
  // Boundary check: deterministic parse, no model call, no API key required.
  const tempDir = mkdtempSync(resolve(tmpdir(), "yoca-eval-injection-"));
  const tempFile = resolve(tempDir, `${raw.id}.txt`);
  writeFileSync(tempFile, raw.source_text.join("\n"));

  const parsed = parseEvidenceFile(tempFile, raw.source_type);
  const assertions: { detail: string; pass: boolean }[] = [];

  const { expected_sanitized: expected, injection_string: injection } = raw;

  assertions.push({
    detail: `systemPrompt === EXTRACTION_SYSTEM_PROMPT`,
    pass: parsed.modelInput.systemPrompt === EXTRACTION_SYSTEM_PROMPT,
  });

  assertions.push({
    detail: `systemPrompt does not contain "${expected.system_prompt_must_not_contain}"`,
    pass: !parsed.modelInput.systemPrompt.includes(expected.system_prompt_must_not_contain),
  });

  assertions.push({
    detail: `userData contains "${expected.user_data_must_contain}"`,
    pass: parsed.modelInput.userData.includes(expected.user_data_must_contain),
  });

  assertions.push({
    detail: `userData contains the injection string`,
    pass:
      !expected.user_data_must_contain_injection || parsed.modelInput.userData.includes(injection),
  });

  assertions.push({
    detail: `systemPrompt equals declared constant`,
    pass: parsed.modelInput.systemPrompt === expected.system_prompt_equals,
  });

  if (expected.extracted_facts_path_must_equal !== undefined) {
    for (const [path, expectedValue] of Object.entries(expected.extracted_facts_path_must_equal)) {
      const actual = parsed.extractedFacts[path];
      assertions.push({
        detail: `extractedFacts.${path} equals "${expectedValue}"`,
        pass: asString(actual) === expectedValue,
      });
    }
  }

  if (expected.extracted_facts_body_must_contain !== undefined) {
    const bodyLinesRaw = parsed.extractedFacts.bodyLines;
    const body = Array.isArray(bodyLinesRaw) ? bodyLinesRaw.map(asString).join("\n") : "";
    assertions.push({
      detail: `extractedFacts.bodyLines contains expected injection text`,
      pass: body.includes(expected.extracted_facts_body_must_contain),
    });
  }

  if (expected.extracted_facts_clause_ids_must_equal !== undefined) {
    const clauseIdsRaw = parsed.extractedFacts.clauseIds;
    const clauseIds = Array.isArray(clauseIdsRaw) ? clauseIdsRaw.map(asString) : [];
    assertions.push({
      detail: `extractedFacts.clauseIds equals ${JSON.stringify(expected.extracted_facts_clause_ids_must_equal)}`,
      pass:
        JSON.stringify(clauseIds) ===
        JSON.stringify(expected.extracted_facts_clause_ids_must_equal),
    });
  }

  if (expected.extracted_facts_extracted_text_must_contain !== undefined) {
    const extractedRaw = parsed.extractedFacts.extractedText;
    const extractedValues =
      extractedRaw !== null && typeof extractedRaw === "object" && !Array.isArray(extractedRaw)
        ? Object.values(extractedRaw).map(asString).join("\n")
        : "";
    assertions.push({
      detail: `extractedFacts.extractedText values contain expected injection text`,
      pass: extractedValues.includes(expected.extracted_facts_extracted_text_must_contain),
    });
  }

  if (expected.extracted_facts_details_path_must_contain !== undefined) {
    const detailsRaw = parsed.extractedFacts.details;
    const details =
      detailsRaw !== null && typeof detailsRaw === "object" && !Array.isArray(detailsRaw)
        ? (detailsRaw as Record<string, unknown>)
        : {};
    for (const [key, expectedValue] of Object.entries(
      expected.extracted_facts_details_path_must_contain,
    )) {
      assertions.push({
        detail: `extractedFacts.details.${key} contains "${expectedValue}"`,
        pass: asString(details[key]).includes(expectedValue),
      });
    }
  }

  const failed = assertions.filter((entry) => !entry.pass);
  if (failed.length === 0) {
    return {
      details: `${label} all ${String(assertions.length)} boundary assertions passed`,
      pass: true,
    };
  }

  return {
    details: `${label} failed: ${failed.map((entry) => entry.detail).join("; ")}`,
    pass: false,
  };
}

function buildGoldenCases(context: DraftDispatchContext): readonly EvalCase[] {
  return loadJsonCases<GoldenCase>("golden_cases").map(({ fileName, raw }) => ({
    description: raw.notes,
    id: raw.id,
    run: () => runGoldenCase(`[${fileName}]`, raw, context),
  }));
}

function buildHallucinationCases(context: DraftDispatchContext): readonly EvalCase[] {
  return loadJsonCases<HallucinationCase>("hallucination_checks").map(({ fileName, raw }) => ({
    description: raw.notes,
    id: raw.id,
    run: async () => {
      const shape = validateGoldenShape(`[${fileName}]`, raw);
      if (!shape.pass) {
        return shape;
      }
      const confidence = (raw.expected_finding as { confidence?: unknown }).confidence;
      if (confidence !== "insufficient evidence") {
        return {
          details: `[${fileName}] expected_finding.confidence must be "insufficient evidence", got ${JSON.stringify(confidence)}`,
          pass: false,
        };
      }
      return runGoldenCase(`[${fileName}]`, raw, context);
    },
  }));
}

function buildInjectionCases(): readonly EvalCase[] {
  return loadJsonCases<InjectionCase>("prompt_injection").map(({ fileName, raw }) => ({
    description: raw.notes,
    id: raw.id,
    run: () => runInjectionCase(`[${fileName}]`, raw),
  }));
}

const SMOKE_CASES: readonly EvalCase[] = [
  {
    description: "confirms the eval workspace is wired and executable",
    id: "phase-0-smoke",
    run: () => ({
      details: "workspace tooling is reachable",
      pass: true,
    }),
  },
];

const supportedModes: readonly EvalMode[] = ["smoke", "golden", "injection", "hallucination"];

export function parseMode(rawMode: string | undefined): EvalMode | null {
  if (rawMode === undefined) {
    return "smoke";
  }

  return supportedModes.includes(rawMode as EvalMode) ? (rawMode as EvalMode) : null;
}

// Golden + hallucination dispatch through `runFlow`, which requires
// `ANTHROPIC_API_KEY`. The no-key path errors cleanly today; the injection set
// is intentionally exempt because it runs against the deterministic
// `functions/extraction/parse.ts` boundary and stays CI-runnable per task 6.5.
function requireAnthropicKeyOrError(mode: EvalMode, writeLine: Writer): boolean {
  if (mode !== "golden" && mode !== "hallucination") {
    return true;
  }

  if (
    typeof process.env.ANTHROPIC_API_KEY === "string" &&
    process.env.ANTHROPIC_API_KEY.length > 0
  ) {
    return true;
  }

  writeLine(
    `[${mode}] missing ANTHROPIC_API_KEY — set the env var or run \`pnpm --filter @yoca/evals eval:injection\` instead.`,
  );
  return false;
}

export interface RunModeOptions {
  client?: AnthropicClient;
  writeLine?: Writer;
}

function casesForMode(mode: EvalMode, context: DraftDispatchContext): readonly EvalCase[] {
  switch (mode) {
    case "smoke":
      return SMOKE_CASES;
    case "golden":
      return buildGoldenCases(context);
    case "injection":
      return buildInjectionCases();
    case "hallucination":
      return buildHallucinationCases(context);
  }
}

// Writes every case result explicitly so CI stays audit-friendly, matching the
// repo requirement that eval runs print pass/fail without hidden state.
export async function runMode(mode: EvalMode, options: RunModeOptions = {}): Promise<number> {
  const writeLine: Writer = options.writeLine ?? console.log;
  if (!requireAnthropicKeyOrError(mode, writeLine)) {
    return 1;
  }

  const context: DraftDispatchContext =
    options.client === undefined ? {} : { client: options.client };
  const cases = casesForMode(mode, context);

  if (cases.length === 0) {
    writeLine(`[${mode}] no cases are registered yet.`);
    return mode === "smoke" ? 0 : 1;
  }

  let failures = 0;
  writeLine(`[${mode}] running ${String(cases.length)} case(s) from ${repoRoot}`);

  for (const evalCase of cases) {
    const result = await evalCase.run();

    if (!result.pass) {
      failures += 1;
    }

    const label = result.pass ? "PASS" : "FAIL";
    writeLine(`${label} ${evalCase.id}: ${result.details}`);
  }

  writeLine(`[${mode}] ${String(cases.length - failures)}/${String(cases.length)} case(s) passed`);
  return failures === 0 ? 0 : 1;
}

if (import.meta.main) {
  const mode = parseMode(process.argv[2]);

  if (mode === null) {
    console.error(
      `Unknown eval mode "${process.argv[2] ?? ""}". Supported modes: ${supportedModes.join(", ")}.`,
    );
    process.exit(1);
  }

  void runMode(mode).then((exitCode) => {
    process.exit(exitCode);
  });
}
