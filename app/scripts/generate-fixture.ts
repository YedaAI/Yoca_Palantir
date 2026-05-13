import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

import { parseEvidenceFile } from "@yoca/functions";

import type {
  ArtifactType,
  ComplianceCase,
  ControlRequirement,
  EvidenceDocument,
  Finding,
  FixtureBundle,
} from "../src/osdk/types.js";

type SourceType = "ticket" | "email" | "pdf-stub";

type CaseFile = {
  business_event_refs: string[];
  control_requirement_id: string;
  evidence_documents: Array<{
    artifact_type: ArtifactType;
    file_path: string;
    id: string;
    source_ref: string;
    source_type: SourceType;
    uploaded_at: string;
  }>;
  expected_confidence: "supported" | "insufficient evidence";
  expected_conflicts: string[];
  expected_missing_artifacts: ArtifactType[];
  id: string;
  opened_at: string;
  priority: "medium" | "high";
  required_artifacts: ArtifactType[];
  reviewer: string;
  state: "open" | "in_review";
  summary: string;
  title: string;
};

type ControlSeed = {
  description: string;
  id: string;
  policy_clause: string;
  required_artifacts: ArtifactType[];
};

const repoRoot = resolve(import.meta.dirname, "../..");
const casesDir = resolve(repoRoot, "sample-data/cases");
const outputPath = resolve(import.meta.dirname, "../src/osdk/fixture.gen.ts");

const controlSeeds: Record<string, ControlSeed> = {
  "CTRL-ASSIGN-001": {
    description:
      "Ownership reassignments must preserve the request ticket, assignment note, and reviewer signoff when the change crosses a queue boundary.",
    id: "CTRL-ASSIGN-001",
    policy_clause: "ASSIGN-2.x",
    required_artifacts: ["request_ticket", "assignment_note", "manager_signoff"],
  },
  "CTRL-HVA-001": {
    description:
      "High-value commitments require the request ticket, approval thread, and signed contract before publication.",
    id: "CTRL-HVA-001",
    policy_clause: "HVA-1.x",
    required_artifacts: ["request_ticket", "approval_thread", "signed_contract"],
  },
  "CTRL-SLA-001": {
    description:
      "SLA breaches need the originating ticket, customer-facing notice, and escalation evidence before publication.",
    id: "CTRL-SLA-001",
    policy_clause: "SLA-2.x",
    required_artifacts: ["request_ticket", "customer_notification", "escalation_note"],
  },
};

function listCaseFiles(): string[] {
  return readdirSync(casesDir)
    .filter((fileName) => fileName.endsWith(".json"))
    .sort()
    .map((fileName) => resolve(casesDir, fileName));
}

function readCaseFile(filePath: string): CaseFile {
  return JSON.parse(readFileSync(filePath, "utf8")) as CaseFile;
}

function caseSummary(caseFile: CaseFile): Pick<ComplianceCase, "priority" | "summary" | "title"> {
  return {
    priority: caseFile.priority,
    summary: caseFile.summary,
    title: caseFile.title,
  };
}

function buildClaim(caseFile: CaseFile, control: ControlRequirement): string {
  if (caseFile.expected_confidence === "insufficient evidence") {
    return "";
  }

  const baseClaimByControl: Record<string, string> = {
    "CTRL-ASSIGN-001":
      "The ownership reassignment is supported by the ticket, assignment narrative, and reviewer signoff.",
    "CTRL-HVA-001":
      "The high-value approval is supported by the request ticket, approval thread, and signed contract.",
    "CTRL-SLA-001":
      "The SLA exception is documented with the originating ticket, customer communication, and escalation evidence.",
  };
  const baseClaim = baseClaimByControl[control.id] ?? control.description;

  if (caseFile.expected_conflicts.length === 0) {
    return baseClaim;
  }

  return `${baseClaim} Reviewer attention is still required for: ${caseFile.expected_conflicts.join("; ")}.`;
}

function buildConfidence(caseFile: CaseFile): Finding["confidence"] {
  if (caseFile.expected_confidence === "insufficient evidence") {
    return "insufficient evidence";
  }

  return caseFile.expected_conflicts.length > 0 ? "mixed" : "supported";
}

function buildFinding(
  caseFile: CaseFile,
  control: ControlRequirement,
  evidence: EvidenceDocument[],
): Finding {
  const confidence = buildConfidence(caseFile);

  return {
    case_id: caseFile.id,
    citations:
      confidence === "insufficient evidence" ? [] : evidence.map((document) => document.id),
    claim: buildClaim(caseFile, control),
    confidence,
    conflicts: [...caseFile.expected_conflicts],
    id: `FIND-${caseFile.id.slice(-3)}`,
    missing_evidence: [...caseFile.expected_missing_artifacts],
  };
}

function ensureControl(caseFile: CaseFile): ControlRequirement {
  const seed = controlSeeds[caseFile.control_requirement_id];
  if (seed === undefined) {
    throw new Error(`Missing control seed for ${caseFile.control_requirement_id}`);
  }

  return {
    description: seed.description,
    id: seed.id,
    policy_clause: seed.policy_clause,
    required_artifacts: [...seed.required_artifacts],
  };
}

function buildEvidenceDocuments(caseFile: CaseFile): EvidenceDocument[] {
  return caseFile.evidence_documents.map((document) => {
    const filePath = resolve(repoRoot, document.file_path);
    const parsed = parseEvidenceFile(filePath, document.source_type);

    return {
      artifact_type: document.artifact_type,
      case_id: caseFile.id,
      extracted_facts: parsed.extractedFacts,
      file_path: document.file_path,
      id: document.id,
      raw_text: parsed.rawText,
      source_ref: document.source_ref,
      source_type: document.source_type,
      uploaded_at: document.uploaded_at,
    };
  });
}

function buildFixture(): FixtureBundle {
  const controlMap = new Map<string, ControlRequirement>();
  const complianceCases: ComplianceCase[] = [];
  const evidenceDocuments: EvidenceDocument[] = [];
  const findings: Finding[] = [];

  for (const filePath of listCaseFiles()) {
    const caseFile = readCaseFile(filePath);
    const control = ensureControl(caseFile);
    controlMap.set(control.id, control);

    const evidence = buildEvidenceDocuments(caseFile);
    const finding = buildFinding(caseFile, control, evidence);

    complianceCases.push({
      business_event_refs: [...caseFile.business_event_refs],
      control_requirement_id: caseFile.control_requirement_id,
      id: caseFile.id,
      opened_at: caseFile.opened_at,
      reviewer: caseFile.reviewer,
      state: caseFile.state,
      ...caseSummary(caseFile),
    });
    evidenceDocuments.push(...evidence);
    findings.push(finding);
  }

  return {
    attestations: [],
    auditEvents: [],
    complianceCases,
    controlRequirements: [...controlMap.values()].sort((left, right) =>
      left.id.localeCompare(right.id),
    ),
    evidenceDocuments,
    evidenceRequests: [],
    findings,
    remediationTasks: [],
    reviewerDecisions: [],
  };
}

function writeFixture(bundle: FixtureBundle): void {
  const fileContents = `// Generated from sample-data/ via app/scripts/generate-fixture.ts.\n// Do not hand-edit this file.\n\nimport type { FixtureBundle } from "./types.js";\n\nexport const fixture = ${JSON.stringify(bundle, null, 2)} satisfies FixtureBundle;\n`;

  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, fileContents);
}

writeFixture(buildFixture());
