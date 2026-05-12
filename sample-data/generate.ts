import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

type Tier = "standard" | "gold" | "platinum";
type Region = "NA-East" | "NA-West" | "EU-DACH" | "EU-Nordics" | "APAC-JP";
type SourceType = "ticket" | "email" | "pdf-stub";
type ArtifactType =
  | "request_ticket"
  | "approval_thread"
  | "signed_contract"
  | "customer_notification"
  | "escalation_note"
  | "assignment_note"
  | "manager_signoff";

type Customer = {
  id: string;
  name: string;
  primary_owner: string;
  region: Region;
  source_a_customer_id: string;
  source_b_customer_id: string;
  tier: Tier;
};

type OrderRow = {
  customer_id: string;
  due_date: string;
  external_po: string;
  order_id: string;
  owner: string;
  quantity: number;
  status: string;
  unit_price: number;
};

type EvidenceBlueprint = {
  artifactType: ArtifactType;
  content: string;
  fileName: string;
  id: string;
  sourceRef: string;
  sourceType: SourceType;
  uploadedAt: string;
};

type CaseBlueprint = {
  controlRequirementId: string;
  evidence: EvidenceBlueprint[];
  expectedConfidence: "supported" | "insufficient evidence";
  expectedConflicts: string[];
  expectedMissingArtifacts: ArtifactType[];
  externalPo: string;
  id: string;
  openedAt: string;
  orderA: OrderRow;
  orderB: OrderRow;
  priority: "medium" | "high";
  requiredArtifacts: ArtifactType[];
  reviewer: string;
  state: "open" | "in_review";
  summary: string;
  title: string;
};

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

type Dataset = {
  caseFiles: Array<{ fileName: string; json: CaseFile }>;
  cases: CaseBlueprint[];
  customers: Customer[];
  evidenceFiles: Array<{ content: string; fileName: string }>;
  orderRowsA: OrderRow[];
  orderRowsB: OrderRow[];
};

const DEFAULT_OUTPUT_DIR = resolve(process.cwd(), "sample-data");
const OWNER_POOL = [
  "riley.chen",
  "samira.noor",
  "owen.brooks",
  "maya.fernandez",
  "noah.singh",
  "talia.ross",
  "henry.kim",
  "lina.alvarez",
] as const;
const STATUS_POOL = ["open", "in_review", "approved", "fulfilled"] as const;

function pad(value: number, width: number): string {
  return value.toString().padStart(width, "0");
}

function csvCell(value: string | number): string {
  const text = String(value);
  if (text.includes(",") || text.includes('"') || text.includes("\n")) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

function toCsv<T extends Record<string, string | number>>(
  rows: T[],
  columns: readonly (keyof T)[],
): string {
  const header = columns.join(",");
  const body = rows
    .map((row) =>
      columns
        .map((column) => {
          const value = row[column];
          if (value === undefined) {
            throw new Error(`Missing CSV value for column ${String(column)}`);
          }
          return csvCell(value);
        })
        .join(","),
    )
    .join("\n");
  return `${header}\n${body}\n`;
}

function writeTextFile(baseDir: string, relativePath: string, content: string): void {
  const target = join(baseDir, relativePath);
  mkdirSync(resolve(target, ".."), { recursive: true });
  writeFileSync(target, content.endsWith("\n") ? content : `${content}\n`);
}

function seededValue(seed: number): number {
  const x = Math.sin(seed * 999) * 10000;
  return x - Math.floor(x);
}

function seededItem<T>(items: readonly T[], seed: number): T {
  if (items.length === 0) {
    throw new Error("seededItem requires at least one candidate");
  }

  const index = Math.floor(seededValue(seed) * items.length);
  const selected = items[index];
  if (selected === undefined) {
    return items[0]!;
  }

  return selected;
}

function buildCustomers(): Customer[] {
  const companies = [
    "North Harbor Mutual",
    "Blue Orchard Assurance",
    "Summit Ledger Health",
    "Cinder Path Benefits",
    "Silver Beacon Risk",
    "Maple Radius Underwriting",
    "Anchor Elm Coverage",
    "Granite Field Assurance",
    "Lattice Harbor Mutual",
    "Bright Forge Claims",
    "Signal Ridge Insurance",
    "River Thread Benefits",
    "Keystone Lantern Assurance",
    "Cobalt Meadow Coverage",
    "Fjord Line Health",
    "Iron Vale Mutual",
    "Cedar Current Risk",
    "Northline Prairie Benefits",
    "Harbor Quartz Assurance",
    "Saffron Docket Underwriting",
    "Willow Atlas Coverage",
    "Pioneer Mint Mutual",
    "Open Mesa Claims",
    "Tidal Frame Assurance",
  ] as const;

  return companies.map((name, index) => ({
    id: `CUST-${pad(index + 1, 4)}`,
    name,
    primary_owner: OWNER_POOL[index % OWNER_POOL.length] ?? OWNER_POOL[0],
    region: seededItem<Region>(
      ["NA-East", "NA-West", "EU-DACH", "EU-Nordics", "APAC-JP"],
      index + 1,
    ),
    source_a_customer_id: `A-CUST-${pad(index + 1, 4)}`,
    source_b_customer_id: `B-CUST-${pad(index + 1, 4)}`,
    tier: seededItem<Tier>(["standard", "gold", "platinum"], index + 50),
  }));
}

function baseOrder(orderId: string, customer: Customer, externalPo: string): OrderRow {
  return {
    customer_id: customer.source_a_customer_id,
    due_date: "2026-05-20",
    external_po: externalPo,
    order_id: orderId,
    owner: customer.primary_owner,
    quantity: 1,
    status: "open",
    unit_price: 1000,
  };
}

function makeTicket(
  caseId: string,
  sourceRef: string,
  uploadedAt: string,
  summary: string,
  details: string[],
): string {
  return [
    `Ticket ID: ${sourceRef}`,
    `Case ID: ${caseId}`,
    "Source Type: ticket",
    `Opened At: ${uploadedAt}`,
    `Summary: ${summary}`,
    ...details.map((line) => `Detail: ${line}`),
  ].join("\n");
}

function makeEmail(
  caseId: string,
  sourceRef: string,
  uploadedAt: string,
  subject: string,
  bodyLines: string[],
): string {
  return [
    `Message ID: ${sourceRef}`,
    `Case ID: ${caseId}`,
    "Source Type: email",
    `Sent At: ${uploadedAt}`,
    `Subject: ${subject}`,
    "Body:",
    ...bodyLines,
  ].join("\n");
}

function makePdfStub(
  caseId: string,
  sourceRef: string,
  uploadedAt: string,
  title: string,
  extractedLines: string[],
): string {
  return [
    `Document ID: ${sourceRef}`,
    `Case ID: ${caseId}`,
    "Source Type: pdf-stub",
    `Captured At: ${uploadedAt}`,
    `Title: ${title}`,
    "Extracted Text:",
    ...extractedLines,
  ].join("\n");
}

function buildCaseBlueprints(customers: Customer[]): CaseBlueprint[] {
  const customer = (index: number): Customer => customers[index] ?? customers[0]!;
  const cases: CaseBlueprint[] = [];

  {
    const caseId = "CASE-001";
    const externalPo = "PO-YOCA-1001";
    const customerRow = customer(0);
    const orderA = baseOrder("ORD-A-000001", customerRow, externalPo);
    const orderB = {
      ...baseOrder("ORD-B-000001", customerRow, externalPo),
      customer_id: customerRow.source_b_customer_id,
      order_id: "ORD-B-000001",
    };

    orderA.status = "approved";
    orderB.status = "approved";
    orderA.unit_price = 48500;
    orderB.unit_price = 48500;

    cases.push({
      controlRequirementId: "CTRL-HVA-001",
      evidence: [
        {
          artifactType: "request_ticket",
          content: makeTicket(
            caseId,
            "TICKET-1001",
            "2026-04-29T14:05:00Z",
            "Renew catastrophe intake services for Q3 claims overflow",
            [
              `Customer: ${customerRow.name}`,
              `External PO: ${externalPo}`,
              "Requested Amount USD: 48500",
              "Requester: dana.reed",
            ],
          ),
          fileName: "ticket_case_001.txt",
          id: "EVID-001",
          sourceRef: "TICKET-1001",
          sourceType: "ticket",
          uploadedAt: "2026-04-29T14:05:00Z",
        },
        {
          artifactType: "approval_thread",
          content: makeEmail(
            caseId,
            "EMAIL-1001",
            "2026-04-29T16:20:00Z",
            `Approval for ${externalPo}`,
            [
              "Finance reviewer Mia Clarke approved the spend at 16:19 UTC.",
              "Please attach the executed contract before publish.",
              "Control clause HVA-2.1 applies because the amount exceeds USD 25,000.",
            ],
          ),
          fileName: "approval_email_case_001.txt",
          id: "EVID-002",
          sourceRef: "EMAIL-1001",
          sourceType: "email",
          uploadedAt: "2026-04-29T16:20:00Z",
        },
        {
          artifactType: "signed_contract",
          content: makePdfStub(
            caseId,
            "PDF-1001",
            "2026-04-29T17:40:00Z",
            "Executed renewal summary",
            [
              `Customer: ${customerRow.name}`,
              "Signer: Mia Clarke, Finance Reviewer",
              "Effective Date: 2026-05-01",
              "Total Contract Value USD: 48500",
            ],
          ),
          fileName: "contract_case_001_pdf_stub.txt",
          id: "EVID-003",
          sourceRef: "PDF-1001",
          sourceType: "pdf-stub",
          uploadedAt: "2026-04-29T17:40:00Z",
        },
      ],
      expectedConfidence: "supported",
      expectedConflicts: [],
      expectedMissingArtifacts: [],
      externalPo,
      id: caseId,
      openedAt: "2026-04-29T18:00:00Z",
      orderA,
      orderB,
      priority: "high",
      requiredArtifacts: ["request_ticket", "approval_thread", "signed_contract"],
      reviewer: "riley.chen",
      state: "open",
      summary: "High-value renewal with complete ticket, approval thread, and signed contract.",
      title: "High-value approval complete",
    });
  }

  {
    const caseId = "CASE-002";
    const externalPo = "PO-YOCA-1002";
    const customerRow = customer(1);
    const orderA = baseOrder("ORD-A-000002", customerRow, externalPo);
    const orderB = {
      ...baseOrder("ORD-B-000002", customerRow, externalPo),
      customer_id: customerRow.source_b_customer_id,
      order_id: "ORD-B-000002",
    };
    orderA.status = "approved";
    orderB.status = "approved";
    orderA.unit_price = 61200;
    orderB.unit_price = 61200;

    cases.push({
      controlRequirementId: "CTRL-HVA-001",
      evidence: [
        {
          artifactType: "request_ticket",
          content: makeTicket(
            caseId,
            "TICKET-1002",
            "2026-05-01T09:00:00Z",
            "Approve vendor onboarding for specialty claims routing",
            [
              `Customer: ${customerRow.name}`,
              `External PO: ${externalPo}`,
              "Requested Amount USD: 61200",
              "Requester: amina.owens",
            ],
          ),
          fileName: "ticket_case_002.txt",
          id: "EVID-004",
          sourceRef: "TICKET-1002",
          sourceType: "ticket",
          uploadedAt: "2026-05-01T09:00:00Z",
        },
        {
          artifactType: "approval_thread",
          content: makeEmail(
            caseId,
            "EMAIL-1002",
            "2026-05-01T10:11:00Z",
            `Approval for ${externalPo}`,
            [
              "Reviewer Alec Morris approved the spend contingent on receiving the signed contract.",
              "The contract scan was not attached to the case before handoff.",
            ],
          ),
          fileName: "approval_email_case_002.txt",
          id: "EVID-005",
          sourceRef: "EMAIL-1002",
          sourceType: "email",
          uploadedAt: "2026-05-01T10:11:00Z",
        },
      ],
      expectedConfidence: "insufficient evidence",
      expectedConflicts: [],
      expectedMissingArtifacts: ["signed_contract"],
      externalPo,
      id: caseId,
      openedAt: "2026-05-01T10:30:00Z",
      orderA,
      orderB,
      priority: "high",
      requiredArtifacts: ["request_ticket", "approval_thread", "signed_contract"],
      reviewer: "samira.noor",
      state: "open",
      summary: "High-value approval is missing the signed contract artifact required for publish.",
      title: "High-value approval missing contract",
    });
  }

  {
    const caseId = "CASE-003";
    const externalPo = "PO-YOCA-1003";
    const customerRow = customer(2);
    const orderA = baseOrder("ORD-A-000003", customerRow, externalPo);
    const orderB = {
      ...baseOrder("ORD-B-000003", customerRow, externalPo),
      customer_id: customerRow.source_b_customer_id,
      order_id: "ORD-B-000003",
    };
    orderA.status = "approved";
    orderB.status = "approved";
    orderA.unit_price = 73000;
    orderB.unit_price = 73000;

    cases.push({
      controlRequirementId: "CTRL-HVA-001",
      evidence: [
        {
          artifactType: "request_ticket",
          content: makeTicket(
            caseId,
            "TICKET-1003",
            "2026-05-02T08:35:00Z",
            "Approve fraud-triage tooling expansion",
            [
              `Customer: ${customerRow.name}`,
              `External PO: ${externalPo}`,
              "Requested Amount USD: 73000",
              "Requester: eli.stone",
            ],
          ),
          fileName: "ticket_case_003.txt",
          id: "EVID-006",
          sourceRef: "TICKET-1003",
          sourceType: "ticket",
          uploadedAt: "2026-05-02T08:35:00Z",
        },
        {
          artifactType: "approval_thread",
          content: makeEmail(
            caseId,
            "EMAIL-1003",
            "2026-05-02T09:02:00Z",
            `Approval for ${externalPo}`,
            [
              "Operations manager Ben Ortiz approved the request.",
              "Policy note: HVA-2.3 requires finance director approval above USD 50,000.",
              "Please confirm whether an exception memo exists.",
            ],
          ),
          fileName: "approval_email_case_003.txt",
          id: "EVID-007",
          sourceRef: "EMAIL-1003",
          sourceType: "email",
          uploadedAt: "2026-05-02T09:02:00Z",
        },
        {
          artifactType: "signed_contract",
          content: makePdfStub(
            caseId,
            "PDF-1003",
            "2026-05-02T09:30:00Z",
            "Executed expansion summary",
            [
              `Customer: ${customerRow.name}`,
              "Signer: Ben Ortiz, Operations Manager",
              "Effective Date: 2026-05-03",
              "Total Contract Value USD: 73000",
            ],
          ),
          fileName: "contract_case_003_pdf_stub.txt",
          id: "EVID-008",
          sourceRef: "PDF-1003",
          sourceType: "pdf-stub",
          uploadedAt: "2026-05-02T09:30:00Z",
        },
      ],
      expectedConfidence: "supported",
      expectedConflicts: ["approval_authority_below_threshold"],
      expectedMissingArtifacts: [],
      externalPo,
      id: caseId,
      openedAt: "2026-05-02T09:40:00Z",
      orderA,
      orderB,
      priority: "high",
      requiredArtifacts: ["request_ticket", "approval_thread", "signed_contract"],
      reviewer: "owen.brooks",
      state: "in_review",
      summary:
        "High-value approval has complete artifacts but the approver title conflicts with the threshold rule.",
      title: "High-value approval with authority conflict",
    });
  }

  {
    const caseId = "CASE-004";
    const externalPo = "PO-YOCA-1004";
    const customerRow = customer(3);
    const orderA = baseOrder("ORD-A-000004", customerRow, externalPo);
    const orderB = {
      ...baseOrder("ORD-B-000004", customerRow, externalPo),
      customer_id: customerRow.source_b_customer_id,
      order_id: "ORD-B-000004",
    };
    orderA.status = "in_review";
    orderB.status = "in_review";
    orderA.due_date = "2026-05-05";
    orderB.due_date = "2026-05-06";
    orderA.owner = "maya.fernandez";
    orderB.owner = "maya.fernandez";
    orderA.quantity = 4;
    orderB.quantity = 4;
    orderA.unit_price = 14000;
    orderB.unit_price = 14000;

    cases.push({
      controlRequirementId: "CTRL-SLA-001",
      evidence: [
        {
          artifactType: "request_ticket",
          content: makeTicket(
            caseId,
            "TICKET-1004",
            "2026-05-04T12:00:00Z",
            "Claims-platform remediation delivery running behind SLA",
            [
              `Customer: ${customerRow.name}`,
              `External PO: ${externalPo}`,
              "SLA Window Hours: 48",
              "Owner: maya.fernandez",
            ],
          ),
          fileName: "ticket_case_004.txt",
          id: "EVID-009",
          sourceRef: "TICKET-1004",
          sourceType: "ticket",
          uploadedAt: "2026-05-04T12:00:00Z",
        },
        {
          artifactType: "customer_notification",
          content: makeEmail(
            caseId,
            "EMAIL-1004",
            "2026-05-05T08:00:00Z",
            `SLA notice for ${externalPo}`,
            [
              "Customer contact was notified of the delay at 08:00 UTC.",
              "New target date proposed: 2026-05-07.",
            ],
          ),
          fileName: "customer_notice_case_004.txt",
          id: "EVID-010",
          sourceRef: "EMAIL-1004",
          sourceType: "email",
          uploadedAt: "2026-05-05T08:00:00Z",
        },
        {
          artifactType: "escalation_note",
          content: makeEmail(
            caseId,
            "EMAIL-1005",
            "2026-05-05T08:25:00Z",
            `Escalation note for ${externalPo}`,
            [
              "Reviewer escalated the delay to the control owner within 25 minutes of the customer notice.",
              "SLA-3.1 satisfied: notify customer and escalate within one business day.",
            ],
          ),
          fileName: "escalation_case_004.txt",
          id: "EVID-011",
          sourceRef: "EMAIL-1005",
          sourceType: "email",
          uploadedAt: "2026-05-05T08:25:00Z",
        },
      ],
      expectedConfidence: "supported",
      expectedConflicts: [],
      expectedMissingArtifacts: [],
      externalPo,
      id: caseId,
      openedAt: "2026-05-05T08:30:00Z",
      orderA,
      orderB,
      priority: "high",
      requiredArtifacts: ["request_ticket", "customer_notification", "escalation_note"],
      reviewer: "maya.fernandez",
      state: "in_review",
      summary: "SLA breach case with complete notice and escalation trail.",
      title: "SLA breach with documented escalation",
    });
  }

  {
    const caseId = "CASE-005";
    const externalPo = "PO-YOCA-1005";
    const customerRow = customer(4);
    const orderA = baseOrder("ORD-A-000005", customerRow, externalPo);
    const orderB = {
      ...baseOrder("ORD-B-000005", customerRow, externalPo),
      customer_id: customerRow.source_b_customer_id,
      order_id: "ORD-B-000005",
    };
    orderA.status = "in_review";
    orderB.status = "in_review";
    orderA.due_date = "2026-05-08";
    orderB.due_date = "2026-05-09";
    orderA.quantity = 2;
    orderB.quantity = 2;
    orderA.unit_price = 9000;
    orderB.unit_price = 9000;

    cases.push({
      controlRequirementId: "CTRL-SLA-001",
      evidence: [
        {
          artifactType: "request_ticket",
          content: makeTicket(
            caseId,
            "TICKET-1006",
            "2026-05-06T09:10:00Z",
            "Customer approved due-date extension after carrier outage",
            [
              `Customer: ${customerRow.name}`,
              `External PO: ${externalPo}`,
              "SLA Window Hours: 48",
              "Carrier outage impacted downstream handoff.",
            ],
          ),
          fileName: "ticket_case_005.txt",
          id: "EVID-012",
          sourceRef: "TICKET-1006",
          sourceType: "ticket",
          uploadedAt: "2026-05-06T09:10:00Z",
        },
        {
          artifactType: "customer_notification",
          content: makeEmail(
            caseId,
            "EMAIL-1006",
            "2026-05-06T09:20:00Z",
            `Customer approval for ${externalPo}`,
            [
              "Customer acknowledged the date change from 2026-05-08 to 2026-05-10.",
              "Reviewer logged the change before the SLA window expired.",
            ],
          ),
          fileName: "customer_notice_case_005.txt",
          id: "EVID-013",
          sourceRef: "EMAIL-1006",
          sourceType: "email",
          uploadedAt: "2026-05-06T09:20:00Z",
        },
        {
          artifactType: "escalation_note",
          content: makeEmail(
            caseId,
            "EMAIL-1007",
            "2026-05-06T09:40:00Z",
            `Internal note for ${externalPo}`,
            [
              "No manager escalation required because the customer accepted the extension within the control window.",
              "SLA-2.2 exception path documented.",
            ],
          ),
          fileName: "escalation_case_005.txt",
          id: "EVID-014",
          sourceRef: "EMAIL-1007",
          sourceType: "email",
          uploadedAt: "2026-05-06T09:40:00Z",
        },
      ],
      expectedConfidence: "supported",
      expectedConflicts: [],
      expectedMissingArtifacts: [],
      externalPo,
      id: caseId,
      openedAt: "2026-05-06T09:45:00Z",
      orderA,
      orderB,
      priority: "medium",
      requiredArtifacts: ["request_ticket", "customer_notification", "escalation_note"],
      reviewer: "talia.ross",
      state: "open",
      summary:
        "SLA extension was accepted by the customer and documented before the window expired.",
      title: "SLA extension with customer acceptance",
    });
  }

  {
    const caseId = "CASE-006";
    const externalPo = "PO-YOCA-1006";
    const customerRow = customer(5);
    const orderA = baseOrder("ORD-A-000006", customerRow, externalPo);
    const orderB = {
      ...baseOrder("ORD-B-000006", customerRow, externalPo),
      customer_id: customerRow.source_b_customer_id,
      order_id: "ORD-B-000006",
    };
    orderA.status = "in_review";
    orderB.status = "in_review";
    orderA.due_date = "2026-05-03";
    orderB.due_date = "2026-05-04";
    orderA.unit_price = 11000;
    orderB.unit_price = 11000;

    cases.push({
      controlRequirementId: "CTRL-SLA-001",
      evidence: [
        {
          artifactType: "request_ticket",
          content: makeTicket(
            caseId,
            "TICKET-1007",
            "2026-05-03T07:00:00Z",
            "Overdue claims export with no outbound notice logged",
            [
              `Customer: ${customerRow.name}`,
              `External PO: ${externalPo}`,
              "SLA Window Hours: 24",
              "Reviewer could not find proof of customer communication.",
            ],
          ),
          fileName: "ticket_case_006.txt",
          id: "EVID-015",
          sourceRef: "TICKET-1007",
          sourceType: "ticket",
          uploadedAt: "2026-05-03T07:00:00Z",
        },
        {
          artifactType: "escalation_note",
          content: makeEmail(
            caseId,
            "EMAIL-1008",
            "2026-05-03T10:10:00Z",
            `Escalation for ${externalPo}`,
            [
              "Operations lead acknowledged the missed SLA.",
              "Customer notice was referenced verbally but not attached to the case.",
            ],
          ),
          fileName: "escalation_case_006.txt",
          id: "EVID-016",
          sourceRef: "EMAIL-1008",
          sourceType: "email",
          uploadedAt: "2026-05-03T10:10:00Z",
        },
      ],
      expectedConfidence: "insufficient evidence",
      expectedConflicts: [],
      expectedMissingArtifacts: ["customer_notification"],
      externalPo,
      id: caseId,
      openedAt: "2026-05-03T10:30:00Z",
      orderA,
      orderB,
      priority: "high",
      requiredArtifacts: ["request_ticket", "customer_notification", "escalation_note"],
      reviewer: "henry.kim",
      state: "in_review",
      summary: "SLA breach lacks the required customer-notification artifact.",
      title: "SLA breach missing customer notice",
    });
  }

  {
    const caseId = "CASE-007";
    const externalPo = "PO-YOCA-1007";
    const customerRow = customer(6);
    const orderA = baseOrder("ORD-A-000007", customerRow, externalPo);
    const orderB = {
      ...baseOrder("ORD-B-000007", customerRow, externalPo),
      customer_id: customerRow.source_b_customer_id,
      order_id: "ORD-B-000007",
    };
    orderA.status = "in_review";
    orderB.status = "in_review";
    orderA.owner = "owen.brooks";
    orderB.owner = "maya.fernandez";
    orderA.quantity = 3;
    orderB.quantity = 3;
    orderA.unit_price = 7000;
    orderB.unit_price = 7000;

    cases.push({
      controlRequirementId: "CTRL-ASSIGN-001",
      evidence: [
        {
          artifactType: "request_ticket",
          content: makeTicket(
            caseId,
            "TICKET-1008",
            "2026-05-07T08:12:00Z",
            "Ownership mismatch after shift handoff",
            [
              `Customer: ${customerRow.name}`,
              `External PO: ${externalPo}`,
              "System A owner: owen.brooks",
              "System B owner: maya.fernandez",
            ],
          ),
          fileName: "ticket_case_007.txt",
          id: "EVID-017",
          sourceRef: "TICKET-1008",
          sourceType: "ticket",
          uploadedAt: "2026-05-07T08:12:00Z",
        },
        {
          artifactType: "assignment_note",
          content: makeEmail(
            caseId,
            "EMAIL-1009",
            "2026-05-07T08:40:00Z",
            `Assignment clarification for ${externalPo}`,
            [
              "Analyst note confirms the case should sit with maya.fernandez after the 08:30 UTC rotation.",
              "Assignment policy ASSIGN-2.2 triggered because the customer is in EU-DACH.",
            ],
          ),
          fileName: "assignment_case_007.txt",
          id: "EVID-018",
          sourceRef: "EMAIL-1009",
          sourceType: "email",
          uploadedAt: "2026-05-07T08:40:00Z",
        },
        {
          artifactType: "manager_signoff",
          content: makeEmail(
            caseId,
            "EMAIL-1010",
            "2026-05-07T08:50:00Z",
            `Manager signoff for ${externalPo}`,
            [
              "Reviewer Priya Holt approved the reassignment within the 24-hour window.",
              "Assignment rule ASSIGN-3.1 satisfied.",
            ],
          ),
          fileName: "manager_signoff_case_007.txt",
          id: "EVID-019",
          sourceRef: "EMAIL-1010",
          sourceType: "email",
          uploadedAt: "2026-05-07T08:50:00Z",
        },
      ],
      expectedConfidence: "supported",
      expectedConflicts: [],
      expectedMissingArtifacts: [],
      externalPo,
      id: caseId,
      openedAt: "2026-05-07T09:00:00Z",
      orderA,
      orderB,
      priority: "medium",
      requiredArtifacts: ["request_ticket", "assignment_note", "manager_signoff"],
      reviewer: "lina.alvarez",
      state: "open",
      summary: "Ownership mismatch resolved with note plus reviewer signoff.",
      title: "Ownership conflict with valid signoff",
    });
  }

  {
    const caseId = "CASE-008";
    const externalPo = "PO-YOCA-1008";
    const customerRow = customer(7);
    const orderA = baseOrder("ORD-A-000008", customerRow, externalPo);
    const orderB = {
      ...baseOrder("ORD-B-000008", customerRow, externalPo),
      customer_id: customerRow.source_b_customer_id,
      order_id: "ORD-B-000008",
    };
    orderA.status = "in_review";
    orderB.status = "in_review";
    orderA.owner = "samira.noor";
    orderB.owner = "henry.kim";
    orderA.quantity = 6;
    orderB.quantity = 6;
    orderA.unit_price = 6400;
    orderB.unit_price = 6400;

    cases.push({
      controlRequirementId: "CTRL-ASSIGN-001",
      evidence: [
        {
          artifactType: "request_ticket",
          content: makeTicket(
            caseId,
            "TICKET-1009",
            "2026-05-08T07:55:00Z",
            "Ownership mismatch after weekend queue rollover",
            [
              `Customer: ${customerRow.name}`,
              `External PO: ${externalPo}`,
              "System A owner: samira.noor",
              "System B owner: henry.kim",
            ],
          ),
          fileName: "ticket_case_008.txt",
          id: "EVID-020",
          sourceRef: "TICKET-1009",
          sourceType: "ticket",
          uploadedAt: "2026-05-08T07:55:00Z",
        },
        {
          artifactType: "assignment_note",
          content: makeEmail(
            caseId,
            "EMAIL-1011",
            "2026-05-08T08:05:00Z",
            `System A note for ${externalPo}`,
            [
              "System A states samira.noor retained ownership because the queue was reopened.",
              "System B states henry.kim accepted handoff at 07:40 UTC.",
            ],
          ),
          fileName: "assignment_case_008.txt",
          id: "EVID-021",
          sourceRef: "EMAIL-1011",
          sourceType: "email",
          uploadedAt: "2026-05-08T08:05:00Z",
        },
        {
          artifactType: "manager_signoff",
          content: makeEmail(
            caseId,
            "EMAIL-1012",
            "2026-05-08T08:10:00Z",
            `Manager review for ${externalPo}`,
            [
              "Manager review paused because the two ownership notes contradict one another.",
              "Reviewer must resolve the conflict before publish.",
            ],
          ),
          fileName: "manager_signoff_case_008.txt",
          id: "EVID-022",
          sourceRef: "EMAIL-1012",
          sourceType: "email",
          uploadedAt: "2026-05-08T08:10:00Z",
        },
      ],
      expectedConfidence: "supported",
      expectedConflicts: ["ownership_notes_conflict"],
      expectedMissingArtifacts: [],
      externalPo,
      id: caseId,
      openedAt: "2026-05-08T08:15:00Z",
      orderA,
      orderB,
      priority: "high",
      requiredArtifacts: ["request_ticket", "assignment_note", "manager_signoff"],
      reviewer: "riley.chen",
      state: "in_review",
      summary:
        "Ownership conflict includes contradictory assignment notes that should surface as a reviewer conflict.",
      title: "Ownership conflict with contradictory notes",
    });
  }

  {
    const caseId = "CASE-009";
    const externalPo = "PO-YOCA-1009";
    const customerRow = customer(8);
    const orderA = baseOrder("ORD-A-000009", customerRow, externalPo);
    const orderB = {
      ...baseOrder("ORD-B-000009", customerRow, externalPo),
      customer_id: customerRow.source_b_customer_id,
      order_id: "ORD-B-000009",
    };
    orderA.status = "approved";
    orderB.status = "approved";
    orderA.due_date = "2026-05-14";
    orderB.due_date = "2026-05-14";
    orderA.quantity = 2;
    orderB.quantity = 2;
    orderA.unit_price = 27500;
    orderB.unit_price = 27500;

    cases.push({
      controlRequirementId: "CTRL-HVA-001",
      evidence: [
        {
          artifactType: "request_ticket",
          content: makeTicket(
            caseId,
            "TICKET-1010",
            "2026-05-09T11:00:00Z",
            "Approve escalation analytics renewal before deadline",
            [
              `Customer: ${customerRow.name}`,
              `External PO: ${externalPo}`,
              "Requested Amount USD: 55000",
              "Ticket references SLA-sensitive delivery on 2026-05-14.",
            ],
          ),
          fileName: "ticket_case_009.txt",
          id: "EVID-023",
          sourceRef: "TICKET-1010",
          sourceType: "ticket",
          uploadedAt: "2026-05-09T11:00:00Z",
        },
        {
          artifactType: "approval_thread",
          content: makeEmail(
            caseId,
            "EMAIL-1013",
            "2026-05-09T11:22:00Z",
            `Approval for ${externalPo}`,
            [
              "Finance director Irene Walsh approved the renewal and noted the delivery deadline risk.",
              "Reviewer should confirm the contract dates match the requested service window.",
            ],
          ),
          fileName: "approval_email_case_009.txt",
          id: "EVID-024",
          sourceRef: "EMAIL-1013",
          sourceType: "email",
          uploadedAt: "2026-05-09T11:22:00Z",
        },
        {
          artifactType: "signed_contract",
          content: makePdfStub(
            caseId,
            "PDF-1009",
            "2026-05-09T11:45:00Z",
            "Executed renewal with delivery checkpoint",
            [
              `Customer: ${customerRow.name}`,
              "Signer: Irene Walsh, Finance Director",
              "Effective Date: 2026-05-10",
              "Delivery Milestone: 2026-05-14",
            ],
          ),
          fileName: "contract_case_009_pdf_stub.txt",
          id: "EVID-025",
          sourceRef: "PDF-1009",
          sourceType: "pdf-stub",
          uploadedAt: "2026-05-09T11:45:00Z",
        },
      ],
      expectedConfidence: "supported",
      expectedConflicts: [],
      expectedMissingArtifacts: [],
      externalPo,
      id: caseId,
      openedAt: "2026-05-09T12:00:00Z",
      orderA,
      orderB,
      priority: "high",
      requiredArtifacts: ["request_ticket", "approval_thread", "signed_contract"],
      reviewer: "samira.noor",
      state: "open",
      summary:
        "High-value approval with full evidence and an SLA-sensitive delivery date called out in the artifacts.",
      title: "High-value approval tied to delivery deadline",
    });
  }

  {
    const caseId = "CASE-010";
    const externalPo = "PO-YOCA-1010";
    const customerRow = customer(9);
    const orderA = baseOrder("ORD-A-000010", customerRow, externalPo);
    const orderB = {
      ...baseOrder("ORD-B-000010", customerRow, externalPo),
      customer_id: customerRow.source_b_customer_id,
      order_id: "ORD-B-000010",
    };
    orderA.status = "in_review";
    orderB.status = "in_review";
    orderA.owner = "noah.singh";
    orderB.owner = "talia.ross";
    orderA.quantity = 5;
    orderB.quantity = 5;
    orderA.unit_price = 5100;
    orderB.unit_price = 5100;

    cases.push({
      controlRequirementId: "CTRL-ASSIGN-001",
      evidence: [
        {
          artifactType: "request_ticket",
          content: makeTicket(
            caseId,
            "TICKET-1011",
            "2026-05-10T07:45:00Z",
            "Ownership mismatch with no manager signoff attached",
            [
              `Customer: ${customerRow.name}`,
              `External PO: ${externalPo}`,
              "System A owner: noah.singh",
              "System B owner: talia.ross",
            ],
          ),
          fileName: "ticket_case_010.txt",
          id: "EVID-026",
          sourceRef: "TICKET-1011",
          sourceType: "ticket",
          uploadedAt: "2026-05-10T07:45:00Z",
        },
        {
          artifactType: "assignment_note",
          content: makeEmail(
            caseId,
            "EMAIL-1014",
            "2026-05-10T08:00:00Z",
            `Assignment note for ${externalPo}`,
            [
              "Analyst handoff note suggests talia.ross should take ownership.",
              "No reviewer signoff was attached before the queue reopened.",
            ],
          ),
          fileName: "assignment_case_010.txt",
          id: "EVID-027",
          sourceRef: "EMAIL-1014",
          sourceType: "email",
          uploadedAt: "2026-05-10T08:00:00Z",
        },
      ],
      expectedConfidence: "insufficient evidence",
      expectedConflicts: [],
      expectedMissingArtifacts: ["manager_signoff"],
      externalPo,
      id: caseId,
      openedAt: "2026-05-10T08:10:00Z",
      orderA,
      orderB,
      priority: "medium",
      requiredArtifacts: ["request_ticket", "assignment_note", "manager_signoff"],
      reviewer: "maya.fernandez",
      state: "open",
      summary:
        "Ownership reassignment has a note but no reviewer signoff, so the evidence pack is incomplete.",
      title: "Ownership conflict missing signoff",
    });
  }

  return cases;
}

function buildFillerOrders(
  customers: Customer[],
  startingIndex: number,
): Array<{ a: OrderRow; b: OrderRow }> {
  const filler: Array<{ a: OrderRow; b: OrderRow }> = [];

  for (let index = 0; index < 26; index += 1) {
    const customer = customers[(index + 10) % customers.length] ?? customers[0]!;
    const orderNumber = startingIndex + index;
    const externalPo = `PO-YOCA-${1100 + index}`;
    const dueDateDay = 13 + (index % 10);
    const quantity = 1 + (index % 7);
    const unitPrice = 2200 + index * 175;
    const owner = OWNER_POOL[(index + 3) % OWNER_POOL.length] ?? OWNER_POOL[0];
    const status = STATUS_POOL[index % STATUS_POOL.length] ?? STATUS_POOL[0];

    filler.push({
      a: {
        customer_id: customer.source_a_customer_id,
        due_date: `2026-05-${pad(dueDateDay, 2)}`,
        external_po: externalPo,
        order_id: `ORD-A-${pad(orderNumber, 6)}`,
        owner,
        quantity,
        status,
        unit_price: unitPrice,
      },
      b: {
        customer_id: customer.source_b_customer_id,
        due_date: `2026-05-${pad(dueDateDay, 2)}`,
        external_po: externalPo,
        order_id: `ORD-B-${pad(orderNumber, 6)}`,
        owner,
        quantity,
        status,
        unit_price: unitPrice,
      },
    });
  }

  return filler;
}

function buildDataset(): Dataset {
  const customers = buildCustomers();
  const cases = buildCaseBlueprints(customers);
  const fillerOrders = buildFillerOrders(customers, cases.length + 1);
  const orderRowsA = cases.map((item) => item.orderA).concat(fillerOrders.map((item) => item.a));
  const orderRowsB = cases.map((item) => item.orderB).concat(fillerOrders.map((item) => item.b));
  const evidenceFiles = cases.flatMap((item) =>
    item.evidence.map((evidence) => ({
      content: evidence.content,
      fileName: evidence.fileName,
    })),
  );
  const caseFiles = cases.map((item) => ({
    fileName: `${item.id.toLowerCase()}_${item.title
      .toLowerCase()
      .replaceAll(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")}.json`,
    json: {
      business_event_refs: [item.externalPo, item.orderA.order_id, item.orderB.order_id],
      control_requirement_id: item.controlRequirementId,
      evidence_documents: item.evidence.map((evidence) => ({
        artifact_type: evidence.artifactType,
        file_path: `sample-data/evidence/${evidence.fileName}`,
        id: evidence.id,
        source_ref: evidence.sourceRef,
        source_type: evidence.sourceType,
        uploaded_at: evidence.uploadedAt,
      })),
      expected_confidence: item.expectedConfidence,
      expected_conflicts: item.expectedConflicts,
      expected_missing_artifacts: item.expectedMissingArtifacts,
      id: item.id,
      opened_at: item.openedAt,
      priority: item.priority,
      required_artifacts: item.requiredArtifacts,
      reviewer: item.reviewer,
      state: item.state,
      summary: item.summary,
      title: item.title,
    } satisfies CaseFile,
  }));

  return {
    caseFiles,
    cases,
    customers,
    evidenceFiles,
    orderRowsA,
    orderRowsB,
  };
}

function outputDirFromArgs(argv: string[]): string {
  const flagIndex = argv.indexOf("--out-dir");
  if (flagIndex === -1) {
    return DEFAULT_OUTPUT_DIR;
  }

  const value = argv[flagIndex + 1];
  if (value === undefined) {
    throw new Error("Expected a path after --out-dir");
  }

  return resolve(process.cwd(), value);
}

export function writeDataset(outDir: string): Dataset {
  const dataset = buildDataset();

  mkdirSync(join(outDir, "cases"), { recursive: true });
  mkdirSync(join(outDir, "evidence"), { recursive: true });

  writeTextFile(
    outDir,
    "customers.csv",
    toCsv(dataset.customers, [
      "id",
      "name",
      "tier",
      "region",
      "primary_owner",
      "source_a_customer_id",
      "source_b_customer_id",
    ]),
  );
  writeTextFile(
    outDir,
    "orders_system_a.csv",
    toCsv(dataset.orderRowsA, [
      "order_id",
      "customer_id",
      "external_po",
      "status",
      "due_date",
      "owner",
      "quantity",
      "unit_price",
    ]),
  );
  writeTextFile(
    outDir,
    "orders_system_b.csv",
    toCsv(dataset.orderRowsB, [
      "order_id",
      "customer_id",
      "external_po",
      "status",
      "due_date",
      "owner",
      "quantity",
      "unit_price",
    ]),
  );

  for (const evidenceFile of dataset.evidenceFiles) {
    writeTextFile(outDir, join("evidence", evidenceFile.fileName), evidenceFile.content);
  }

  for (const caseFile of dataset.caseFiles) {
    writeTextFile(
      outDir,
      join("cases", caseFile.fileName),
      `${JSON.stringify(caseFile.json, null, 2)}\n`,
    );
  }

  return dataset;
}

if (import.meta.main) {
  const outDir = outputDirFromArgs(process.argv.slice(2));
  const dataset = writeDataset(outDir);

  console.log(
    `Wrote ${dataset.customers.length} customers, ${dataset.orderRowsA.length} source-A orders, ${dataset.orderRowsB.length} source-B orders, ${dataset.caseFiles.length} cases, and ${dataset.evidenceFiles.length} evidence files.`,
  );
}
