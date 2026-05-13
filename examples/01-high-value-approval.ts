import { fixture } from "../app/src/osdk/fixture.gen.js";

function formatLabel(label: string): string {
  return label.replaceAll("_", " ");
}

function requireItem<T>(value: T | undefined, message: string): T {
  if (value === undefined) {
    throw new Error(message);
  }

  return value;
}

const caseRecord = requireItem(
  fixture.complianceCases.find((candidate) => candidate.id === "CASE-001"),
  "CASE-001 not found.",
);
const control = requireItem(
  fixture.controlRequirements.find(
    (candidate) => candidate.id === caseRecord.control_requirement_id,
  ),
  `Control ${caseRecord.control_requirement_id} not found.`,
);
const finding = requireItem(
  fixture.findings.find((candidate) => candidate.case_id === caseRecord.id),
  `Finding for ${caseRecord.id} not found.`,
);
const evidence = fixture.evidenceDocuments.filter(
  (candidate) => candidate.case_id === caseRecord.id,
);

console.log("Yoca example: high-value approval");
console.log("");
console.log(`Case: ${caseRecord.id} — ${caseRecord.title}`);
console.log(`Control: ${control.id} (${control.policy_clause})`);
console.log(`Reviewer: ${caseRecord.reviewer}`);
console.log("");
console.log("Required artifacts:");
for (const artifact of control.required_artifacts) {
  console.log(`- ${formatLabel(artifact)}`);
}
console.log("");
console.log("Attached evidence:");
for (const document of evidence) {
  console.log(
    `- ${document.id}: ${formatLabel(document.artifact_type)} via ${document.source_type}`,
  );
}
console.log("");
console.log("Draft finding:");
console.log(
  finding.claim.length > 0
    ? finding.claim
    : "No publishable claim yet because the fixture marks the case as insufficient evidence.",
);
console.log(`Confidence: ${finding.confidence}`);
console.log(`Citations: ${finding.citations.length === 0 ? "none" : finding.citations.join(", ")}`);
console.log(
  `Missing evidence: ${
    finding.missing_evidence.length === 0
      ? "none"
      : finding.missing_evidence.map((artifact) => formatLabel(artifact)).join(", ")
  }`,
);
console.log(`Conflicts: ${finding.conflicts.length === 0 ? "none" : finding.conflicts.join("; ")}`);
console.log("");
console.log(
  "This example uses the generated fixture draft, so no model key is required. In the app, approving this clean pack publishes an attestation immediately.",
);
