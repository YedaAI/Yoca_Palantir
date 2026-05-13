// OSDK fixture types. The core fields mirror ontology/objects.md; a small set
// of fixture-only display fields (`title`, `summary`, `priority`, `raw_text`,
// `file_path`) make the local reviewer app usable without a separate media
// service or presentation object layer.

export type JsonPrimitive = boolean | null | number | string;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type ArtifactType =
  | "request_ticket"
  | "approval_thread"
  | "signed_contract"
  | "customer_notification"
  | "escalation_note"
  | "assignment_note"
  | "manager_signoff";

export type CaseState = "open" | "in_review" | "approved" | "rejected" | "published";
export type Priority = "medium" | "high";
export type SourceType = "ticket" | "email" | "pdf-stub";
export type FindingConfidence = "supported" | "mixed" | "insufficient evidence";
export type ReviewerDecisionOutcome = "approved" | "rejected";
export type AuditEventKind =
  | "RequestEvidence"
  | "ApproveFinding"
  | "RejectFinding"
  | "CreateRemediationTask"
  | "PublishAttestation"
  | "RedraftFinding";

export type NonEmptyStringArray = readonly [string, ...string[]];

export type ComplianceCase = {
  business_event_refs: string[];
  control_requirement_id: string;
  id: string;
  opened_at: string;
  priority: Priority;
  reviewer: string;
  state: CaseState;
  summary: string;
  title: string;
};

export type ControlRequirement = {
  description: string;
  id: string;
  policy_clause: string;
  required_artifacts: ArtifactType[];
};

export type EvidenceDocument = {
  artifact_type: ArtifactType;
  case_id: string;
  extracted_facts: Record<string, JsonValue>;
  file_path: string;
  id: string;
  raw_text: string;
  source_ref: string;
  source_type: SourceType;
  uploaded_at: string;
};

export type Finding = {
  case_id: string;
  citations: string[];
  claim: string;
  confidence: FindingConfidence;
  conflicts: string[];
  id: string;
  missing_evidence: ArtifactType[];
};

export type ReviewerDecision = {
  comment: string;
  decided_at: string;
  decision: ReviewerDecisionOutcome;
  finding_id: string;
  id: string;
  reviewer: string;
};

export type Attestation = {
  case_id: string;
  finding_ids: NonEmptyStringArray;
  id: string;
  published_at: string;
  signed_by: string;
};

export type EvidenceRequest = {
  artifact_type: ArtifactType;
  case_id: string;
  due_by: string;
  id: string;
  reason: string;
  requested_at: string;
  requested_by: string;
};

export type RemediationTask = {
  case_id: string;
  created_at: string;
  finding_id: string;
  id: string;
  owner: string;
  status: "open";
  task_summary: string;
};

export type AuditEvent = {
  actor: string;
  case_id: string;
  data: Record<string, JsonValue>;
  happened_at: string;
  id: string;
  kind: AuditEventKind;
  summary: string;
};

export type FixtureBundle = {
  attestations: Attestation[];
  auditEvents: AuditEvent[];
  complianceCases: ComplianceCase[];
  controlRequirements: ControlRequirement[];
  evidenceDocuments: EvidenceDocument[];
  evidenceRequests: EvidenceRequest[];
  findings: Finding[];
  remediationTasks: RemediationTask[];
  reviewerDecisions: ReviewerDecision[];
};
