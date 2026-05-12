import { buildAttestation } from "../../../functions/attestations/build.js";
import {
  checkApproveFinding,
  checkCreateRemediationTask,
  checkPublishAttestation,
  checkRejectFinding,
  checkRequestEvidence,
} from "../../../functions/rules/check.js";

import {
  ApproveFindingAction,
  type ApproveFindingInput,
  type ActionDef,
  AuditEventDef,
  AttestationDef,
  ComplianceCaseDef,
  ControlRequirementDef,
  CreateRemediationTaskAction,
  type CreateRemediationTaskInput,
  EvidenceDocumentDef,
  EvidenceRequestDef,
  FindingDef,
  type ObjectDef,
  PublishAttestationAction,
  type PublishAttestationInput,
  RejectFindingAction,
  type RejectFindingInput,
  RemediationTaskDef,
  RequestEvidenceAction,
  type RequestEvidenceInput,
  ReviewerDecisionDef,
} from "./object-defs.js";
import { fixture } from "./fixture.gen.js";
import type {
  ArtifactType,
  AuditEvent,
  Attestation,
  CaseState,
  EvidenceRequest,
  Finding,
  FixtureBundle,
  JsonValue,
  ReviewerDecision,
} from "./types.js";

type Comparable = boolean | number | string;

export type FieldFilter<V> =
  | V
  | {
      $eq: V;
    }
  | {
      $in: readonly V[];
    }
  | {
      $ne: V;
    };

export type WhereClause<T> = {
  [K in keyof T]?: T[K] extends Comparable ? FieldFilter<T[K]> : never;
};

export type FetchPageResult<T> = {
  data: T[];
  nextPageToken?: string;
};

export interface ObjectSet<T> {
  fetchOne(primaryKey: string): Promise<T>;
  fetchOneOrNull(primaryKey: string): Promise<T | null>;
  fetchPage(opts?: { pageSize?: number }): Promise<FetchPageResult<T>>;
  where(clause: WhereClause<T>): ObjectSet<T>;
}

export type CreateReviewerDecisionInput = {
  comment: string;
  decision: ReviewerDecision["decision"];
  finding_id: string;
  reviewer: string;
};

export interface ReplaceFindingDraftInput {
  citations: readonly string[];
  claim: string;
  confidence: Finding["confidence"];
  conflicts: readonly string[];
  finding_id: string;
  missing_evidence: readonly ArtifactType[];
  // Optional actor written into the audit event the dev-proxy emits when the
  // reviewer pulls a fresh model draft. Defaults to "yoca-model"; pass the
  // signed-in reviewer to attribute the redraft to a person instead.
  actor?: string;
}

export interface YocaClient {
  <TApi extends string, TModel>(def: ObjectDef<TApi, TModel>): ObjectSet<TModel>;
  applyAction<TInput>(
    action: ActionDef<string, TInput>,
    input: TInput,
  ): Promise<AuditEvent | Attestation | EvidenceRequest>;
  createReviewerDecision(input: CreateReviewerDecisionInput): Promise<ReviewerDecision>;
  recentAuditEvents(caseId?: string): AuditEvent[];
  // Phase 9.4 hook: lets the dev-proxy redraft path overwrite the local
  // fixture's draft Finding without going through an OSDK action. Real Foundry
  // tenants would write back via an Action; the fixture stays simple.
  replaceFindingDraft(input: ReplaceFindingDraftInput): Finding;
  resetFixtureState(): void;
}

function matchesField<V extends Comparable | undefined>(value: V, filter: FieldFilter<V>): boolean {
  if (typeof filter === "object" && filter !== null) {
    if ("$eq" in filter) {
      return value === filter.$eq;
    }
    if ("$ne" in filter) {
      return value !== filter.$ne;
    }
    if ("$in" in filter) {
      return filter.$in.includes(value as never);
    }
  }

  return value === filter;
}

function matchesWhere<T>(row: T, where: WhereClause<T> | undefined): boolean {
  if (where === undefined) {
    return true;
  }

  for (const key of Object.keys(where) as Array<keyof T>) {
    const filter = where[key];
    if (filter === undefined) {
      continue;
    }

    if (!matchesField(row[key] as Comparable, filter as FieldFilter<Comparable>)) {
      return false;
    }
  }

  return true;
}

function createLiveState(): FixtureBundle {
  return structuredClone(fixture);
}

let liveState = createLiveState();

function nextNumericId(prefix: string, rows: Array<{ id: string }>): string {
  return `${prefix}-${String(rows.length + 1).padStart(4, "0")}`;
}

function requireCase(caseId: string) {
  const caseRecord = liveState.complianceCases.find((candidate) => candidate.id === caseId);
  if (caseRecord === undefined) {
    throw new Error(`ComplianceCase ${caseId} not found.`);
  }

  return caseRecord;
}

function requireFinding(findingId: string): Finding {
  const finding = liveState.findings.find((candidate) => candidate.id === findingId);
  if (finding === undefined) {
    throw new Error(`Finding ${findingId} not found.`);
  }

  return finding;
}

function requireReviewerDecision(reviewerDecisionId: string): ReviewerDecision {
  const decision = liveState.reviewerDecisions.find(
    (candidate) => candidate.id === reviewerDecisionId,
  );
  if (decision === undefined) {
    throw new Error(`ReviewerDecision ${reviewerDecisionId} not found.`);
  }

  return decision;
}

function requireControlForCase(caseId: string) {
  const caseRecord = requireCase(caseId);
  const control = liveState.controlRequirements.find(
    (candidate) => candidate.id === caseRecord.control_requirement_id,
  );
  if (control === undefined) {
    throw new Error(`ControlRequirement ${caseRecord.control_requirement_id} not found.`);
  }

  return control;
}

function requireNonEmptyReviewer(reviewer: string): void {
  if (reviewer.trim().length === 0) {
    throw new Error("ReviewerDecision requires a non-empty reviewer.");
  }
}

function assertFindingBelongsToCase(actionName: string, finding: Finding, caseId: string): void {
  if (finding.case_id !== caseId) {
    throw new Error(
      `${actionName} is blocked because finding ${finding.id} belongs to ${finding.case_id}, not ${caseId}.`,
    );
  }
}

function assertDecisionTargetsFinding(
  actionName: string,
  decision: ReviewerDecision,
  findingId: string,
): void {
  if (decision.finding_id !== findingId) {
    throw new Error(
      `${actionName} is blocked because reviewer decision ${decision.id} targets finding ${decision.finding_id}, not ${findingId}.`,
    );
  }
}

function insertAuditEvent(input: {
  actor: string;
  case_id: string;
  data: Record<string, JsonValue>;
  happened_at: string;
  kind: AuditEvent["kind"];
  summary: string;
}): AuditEvent {
  const event: AuditEvent = {
    actor: input.actor,
    case_id: input.case_id,
    data: input.data,
    happened_at: input.happened_at,
    id: nextNumericId("AUD", liveState.auditEvents),
    kind: input.kind,
    summary: input.summary,
  };
  liveState.auditEvents.push(event);
  return event;
}

function updateCaseState(caseId: string, state: CaseState): void {
  const caseRecord = requireCase(caseId);
  caseRecord.state = state;
}

function makeObjectSet<TApi extends string, T>(
  def: ObjectDef<TApi, T>,
  getAll: () => ReadonlyArray<T>,
  appliedWheres: WhereClause<T>[] = [],
): ObjectSet<T> {
  const resolve = (): T[] =>
    getAll().filter((row) => appliedWheres.every((clause) => matchesWhere(row, clause)));

  return {
    fetchOne(primaryKey) {
      const row = resolve().find(
        (candidate) => (candidate as Record<string, unknown>)[def.primaryKeyApiName] === primaryKey,
      );
      if (row === undefined) {
        throw new Error(`${def.apiName} ${primaryKey} not found.`);
      }

      return Promise.resolve(row);
    },
    fetchOneOrNull(primaryKey) {
      const row = resolve().find(
        (candidate) => (candidate as Record<string, unknown>)[def.primaryKeyApiName] === primaryKey,
      );
      return Promise.resolve(row ?? null);
    },
    fetchPage(opts) {
      const all = resolve();
      const size = opts?.pageSize ?? Number.POSITIVE_INFINITY;
      return Promise.resolve({ data: all.slice(0, size) });
    },
    where(clause) {
      return makeObjectSet(def, getAll, [...appliedWheres, clause]);
    },
  };
}

const objectSources = new Map<string, () => ReadonlyArray<unknown>>([
  [ComplianceCaseDef.apiName, () => liveState.complianceCases],
  [ControlRequirementDef.apiName, () => liveState.controlRequirements],
  [EvidenceDocumentDef.apiName, () => liveState.evidenceDocuments],
  [FindingDef.apiName, () => liveState.findings],
  [ReviewerDecisionDef.apiName, () => liveState.reviewerDecisions],
  [AttestationDef.apiName, () => liveState.attestations],
  [AuditEventDef.apiName, () => liveState.auditEvents],
  [EvidenceRequestDef.apiName, () => liveState.evidenceRequests],
  [RemediationTaskDef.apiName, () => liveState.remediationTasks],
]);

function applyRequestEvidence(input: RequestEvidenceInput): EvidenceRequest {
  const control = requireControlForCase(input.case_id);
  const decision = checkRequestEvidence(control.required_artifacts, input.artifact_type);
  if (!decision.allow) {
    throw new Error(decision.reason);
  }

  const request: EvidenceRequest = {
    artifact_type: input.artifact_type,
    case_id: input.case_id,
    due_by: input.due_by,
    id: nextNumericId("REQ", liveState.evidenceRequests),
    reason: input.reason,
    requested_at: new Date().toISOString(),
    requested_by: input.requested_by,
  };
  liveState.evidenceRequests.push(request);
  insertAuditEvent({
    actor: input.requested_by,
    case_id: input.case_id,
    data: {
      artifact_type: input.artifact_type,
      due_by: input.due_by,
      request_id: request.id,
      requested_by: input.requested_by,
    },
    happened_at: request.requested_at,
    kind: "RequestEvidence",
    summary: `Requested ${input.artifact_type} evidence by ${input.due_by.slice(0, 10)}.`,
  });
  return request;
}

function applyApproveFinding(input: ApproveFindingInput): AuditEvent {
  const finding = requireFinding(input.finding_id);
  assertFindingBelongsToCase("ApproveFinding", finding, input.case_id);
  const decision = requireReviewerDecision(input.reviewer_decision_id);
  assertDecisionTargetsFinding("ApproveFinding", decision, finding.id);
  const rule = checkApproveFinding({ decision: decision.decision, id: decision.id });
  if (!rule.allow) {
    throw new Error(rule.reason);
  }

  updateCaseState(input.case_id, "approved");
  return insertAuditEvent({
    actor: input.requested_by,
    case_id: input.case_id,
    data: {
      finding_id: input.finding_id,
      reviewer_decision_id: input.reviewer_decision_id,
    },
    happened_at: decision.decided_at,
    kind: "ApproveFinding",
    summary: `Approved finding ${input.finding_id}.`,
  });
}

function applyRejectFinding(input: RejectFindingInput): AuditEvent {
  const finding = requireFinding(input.finding_id);
  assertFindingBelongsToCase("RejectFinding", finding, input.case_id);
  const decision = requireReviewerDecision(input.reviewer_decision_id);
  assertDecisionTargetsFinding("RejectFinding", decision, finding.id);
  const rule = checkRejectFinding({ decision: decision.decision, id: decision.id });
  if (!rule.allow) {
    throw new Error(rule.reason);
  }

  updateCaseState(input.case_id, "rejected");
  return insertAuditEvent({
    actor: input.requested_by,
    case_id: input.case_id,
    data: {
      finding_id: input.finding_id,
      reason: input.reason,
      reviewer_decision_id: input.reviewer_decision_id,
    },
    happened_at: decision.decided_at,
    kind: "RejectFinding",
    summary: `Rejected finding ${input.finding_id}.`,
  });
}

function applyCreateRemediationTask(input: CreateRemediationTaskInput): AuditEvent {
  const finding = requireFinding(input.finding_id);
  assertFindingBelongsToCase("CreateRemediationTask", finding, input.case_id);
  const decision = requireReviewerDecision(input.reviewer_decision_id);
  assertDecisionTargetsFinding("CreateRemediationTask", decision, finding.id);
  const rule = checkCreateRemediationTask({
    conflicts: finding.conflicts,
    id: finding.id,
    missingEvidence: finding.missing_evidence,
  });
  if (!rule.allow) {
    throw new Error(rule.reason);
  }

  const createdAt = new Date().toISOString();
  liveState.remediationTasks.push({
    case_id: input.case_id,
    created_at: createdAt,
    finding_id: input.finding_id,
    id: nextNumericId("REM", liveState.remediationTasks),
    owner: input.owner,
    status: "open",
    task_summary: input.task_summary,
  });
  return insertAuditEvent({
    actor: input.requested_by,
    case_id: input.case_id,
    data: {
      finding_id: input.finding_id,
      owner: input.owner,
      reviewer_decision_id: input.reviewer_decision_id,
      task_summary: input.task_summary,
    },
    happened_at: createdAt,
    kind: "CreateRemediationTask",
    summary: `Opened remediation task for ${input.owner}.`,
  });
}

function applyPublishAttestation(input: PublishAttestationInput): Attestation {
  if (liveState.attestations.some((candidate) => candidate.case_id === input.case_id)) {
    throw new Error(`ComplianceCase ${input.case_id} already has a published attestation.`);
  }

  const decision = requireReviewerDecision(input.reviewer_decision_id);
  const reviewedFinding = requireFinding(decision.finding_id);
  assertFindingBelongsToCase("PublishAttestation", reviewedFinding, input.case_id);
  if (decision.decision !== "approved") {
    throw new Error(
      `PublishAttestation is blocked because reviewer decision ${decision.id} is ${decision.decision}.`,
    );
  }
  if (!input.finding_ids.includes(reviewedFinding.id)) {
    throw new Error(
      `PublishAttestation is blocked because reviewer decision ${decision.id} does not reference one of the requested findings.`,
    );
  }
  const findings = input.finding_ids.map((findingId) => requireFinding(findingId));
  const publishRule = checkPublishAttestation(
    findings.map((finding) => ({
      conflicts: finding.conflicts,
      id: finding.id,
      missingEvidence: finding.missing_evidence,
    })),
  );
  if (!publishRule.allow) {
    throw new Error(publishRule.reason);
  }

  if (findings.some((finding) => finding.case_id !== input.case_id)) {
    throw new Error("PublishAttestation can only bundle findings from one case.");
  }

  const attestation = buildAttestation({
    caseId: input.case_id,
    findingIds: input.finding_ids,
    id: nextNumericId("ATT", liveState.attestations),
    publishedAt: new Date().toISOString(),
    reviewerDecisionId: input.reviewer_decision_id,
    signedBy: input.signed_by,
  });
  const published: Attestation = {
    case_id: attestation.caseId,
    finding_ids: attestation.findingIds,
    id: attestation.id,
    published_at: attestation.publishedAt,
    signed_by: attestation.signedBy,
  };
  liveState.attestations.push(published);
  updateCaseState(input.case_id, "published");
  insertAuditEvent({
    actor: input.requested_by,
    case_id: input.case_id,
    data: {
      finding_ids: [...input.finding_ids],
      reviewer_decision_id: decision.id,
      signed_by: input.signed_by,
    },
    happened_at: published.published_at,
    kind: "PublishAttestation",
    summary: `Published attestation ${published.id}.`,
  });
  return published;
}

function buildClient(): YocaClient {
  const fn = (<TApi extends string, TModel>(def: ObjectDef<TApi, TModel>): ObjectSet<TModel> => {
    const source = objectSources.get(def.apiName);
    if (source === undefined) {
      throw new Error(`No object source registered for ${def.apiName}.`);
    }

    return makeObjectSet(def, source as () => ReadonlyArray<TModel>);
  }) as YocaClient;

  fn.createReviewerDecision = (input) =>
    Promise.resolve().then(() => {
      requireNonEmptyReviewer(input.reviewer);
      const finding = requireFinding(input.finding_id);
      const decision: ReviewerDecision = {
        comment: input.comment,
        decided_at: new Date().toISOString(),
        decision: input.decision,
        finding_id: finding.id,
        id: nextNumericId("DEC", liveState.reviewerDecisions),
        reviewer: input.reviewer,
      };
      liveState.reviewerDecisions.push(decision);
      return decision;
    });

  // Real OSDK's `applyAction` returns a Promise and surfaces rule failures as
  // rejections, not synchronous throws. Routing through `Promise.resolve().then`
  // guarantees any synchronous throw inside the dispatcher becomes a rejected
  // promise, matching the OSDK swap-path doc in `app/src/osdk/README.md`.
  fn.applyAction = (action, input) =>
    Promise.resolve().then(() => {
      if (action.apiName === RequestEvidenceAction.apiName) {
        return applyRequestEvidence(input as RequestEvidenceInput);
      }
      if (action.apiName === ApproveFindingAction.apiName) {
        return applyApproveFinding(input as ApproveFindingInput);
      }
      if (action.apiName === RejectFindingAction.apiName) {
        return applyRejectFinding(input as RejectFindingInput);
      }
      if (action.apiName === CreateRemediationTaskAction.apiName) {
        return applyCreateRemediationTask(input as CreateRemediationTaskInput);
      }
      if (action.apiName === PublishAttestationAction.apiName) {
        return applyPublishAttestation(input as PublishAttestationInput);
      }

      throw new Error(`Unhandled action ${(action as { apiName: string }).apiName}.`);
    });

  // Sort by timestamp first, then by audit id as a stable tiebreaker. Two
  // events fired in the same JS tick share `happened_at` to the millisecond,
  // and `id` is a monotonic counter from `nextNumericId`, so the larger id is
  // always the more recent event.
  fn.recentAuditEvents = (caseId) =>
    [...liveState.auditEvents]
      .filter((event) => caseId === undefined || event.case_id === caseId)
      .sort((left, right) => {
        const byTime = right.happened_at.localeCompare(left.happened_at);
        if (byTime !== 0) {
          return byTime;
        }
        return right.id.localeCompare(left.id);
      });

  fn.resetFixtureState = () => {
    liveState = createLiveState();
  };

  // Overwrites the draft fields of an existing Finding. Used by the dev-proxy
  // Redraft button (Phase 9.4); not exposed as an Action because real-tenant
  // redrafts will run server-side and write back through the ontology pipeline.
  // Emits a RedraftFinding audit event so the activity feed shows the model
  // touched the draft even though no governed Action ran.
  fn.replaceFindingDraft = (input) => {
    const finding = requireFinding(input.finding_id);
    const before = {
      citations: [...finding.citations],
      claim: finding.claim,
      confidence: finding.confidence,
      conflicts: [...finding.conflicts],
      missing_evidence: [...finding.missing_evidence],
    };
    finding.citations = [...input.citations];
    finding.claim = input.claim;
    finding.confidence = input.confidence;
    finding.conflicts = [...input.conflicts];
    finding.missing_evidence = [...input.missing_evidence];

    const changes: string[] = [];
    if (before.claim !== finding.claim) changes.push("claim");
    if (before.confidence !== finding.confidence)
      changes.push(`confidence → ${finding.confidence}`);
    const citationsChanged =
      before.citations.length !== finding.citations.length ||
      before.citations.some((id, index) => id !== finding.citations[index]);
    if (citationsChanged) changes.push(`${String(finding.citations.length)} citation(s)`);
    const missingChanged =
      before.missing_evidence.length !== finding.missing_evidence.length ||
      before.missing_evidence.some((id, index) => id !== finding.missing_evidence[index]);
    if (missingChanged) changes.push(`${String(finding.missing_evidence.length)} missing`);
    const conflictsChanged =
      before.conflicts.length !== finding.conflicts.length ||
      before.conflicts.some((id, index) => id !== finding.conflicts[index]);
    if (conflictsChanged) changes.push(`${String(finding.conflicts.length)} conflict(s)`);

    insertAuditEvent({
      actor: input.actor ?? "yoca-model",
      case_id: finding.case_id,
      data: {
        finding_id: finding.id,
        changed: changes,
      },
      happened_at: new Date().toISOString(),
      kind: "RedraftFinding",
      summary:
        changes.length === 0
          ? `Model redraft matched the existing draft for ${finding.id}.`
          : `Model redraft updated ${changes.join(", ")} on ${finding.id}.`,
    });
    return finding;
  };

  return fn;
}

export const client = buildClient();

export function artifactLabel(artifactType: ArtifactType): string {
  return artifactType.replaceAll("_", " ");
}
