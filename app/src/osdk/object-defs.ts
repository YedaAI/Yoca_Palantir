import type {
  ArtifactType,
  Attestation,
  AuditEvent,
  ComplianceCase,
  ControlRequirement,
  EvidenceRequest,
  EvidenceDocument,
  Finding,
  NonEmptyStringArray,
  RemediationTask,
  ReviewerDecision,
} from "./types.js";

export type ObjectDef<TApi extends string, TModel> = {
  apiName: TApi;
  primaryKeyApiName: keyof TModel & string;
};

export type ActionDef<TApi extends string, TInput> = {
  apiName: TApi;
  kind: "action";
  payload: TInput;
};

function defineObject<TApi extends string, TModel>(
  apiName: TApi,
  primaryKeyApiName: keyof TModel & string,
): ObjectDef<TApi, TModel> {
  return { apiName, primaryKeyApiName };
}

function defineAction<TApi extends string, TInput>(apiName: TApi): ActionDef<TApi, TInput> {
  return { apiName, kind: "action", payload: undefined as TInput };
}

export const ComplianceCaseDef = defineObject<"ComplianceCase", ComplianceCase>(
  "ComplianceCase",
  "id",
);
export const ControlRequirementDef = defineObject<"ControlRequirement", ControlRequirement>(
  "ControlRequirement",
  "id",
);
export const EvidenceDocumentDef = defineObject<"EvidenceDocument", EvidenceDocument>(
  "EvidenceDocument",
  "id",
);
export const FindingDef = defineObject<"Finding", Finding>("Finding", "id");
export const ReviewerDecisionDef = defineObject<"ReviewerDecision", ReviewerDecision>(
  "ReviewerDecision",
  "id",
);
export const AttestationDef = defineObject<"Attestation", Attestation>("Attestation", "id");
export const AuditEventDef = defineObject<"AuditEvent", AuditEvent>("AuditEvent", "id");
export const EvidenceRequestDef = defineObject<"EvidenceRequest", EvidenceRequest>(
  "EvidenceRequest",
  "id",
);
export const RemediationTaskDef = defineObject<"RemediationTask", RemediationTask>(
  "RemediationTask",
  "id",
);

export type RequestEvidenceInput = {
  artifact_type: ArtifactType;
  case_id: string;
  due_by: string;
  reason: string;
  requested_by: string;
};

export type ApproveFindingInput = {
  case_id: string;
  finding_id: string;
  requested_by: string;
  reviewer_decision_id: string;
};

export type RejectFindingInput = {
  case_id: string;
  finding_id: string;
  reason: string;
  requested_by: string;
  reviewer_decision_id: string;
};

export type CreateRemediationTaskInput = {
  case_id: string;
  finding_id: string;
  owner: string;
  requested_by: string;
  reviewer_decision_id: string;
  task_summary: string;
};

export type PublishAttestationInput = {
  case_id: string;
  finding_ids: NonEmptyStringArray;
  requested_by: string;
  reviewer_decision_id: string;
  signed_by: string;
};

export const RequestEvidenceAction = defineAction<"RequestEvidence", RequestEvidenceInput>(
  "RequestEvidence",
);
export const ApproveFindingAction = defineAction<"ApproveFinding", ApproveFindingInput>(
  "ApproveFinding",
);
export const RejectFindingAction = defineAction<"RejectFinding", RejectFindingInput>(
  "RejectFinding",
);
export const CreateRemediationTaskAction = defineAction<
  "CreateRemediationTask",
  CreateRemediationTaskInput
>("CreateRemediationTask");
export const PublishAttestationAction = defineAction<"PublishAttestation", PublishAttestationInput>(
  "PublishAttestation",
);
