// Generated from sample-data/ via app/scripts/generate-fixture.ts.
// Do not hand-edit this file.

import type { FixtureBundle } from "./types.js";

export const fixture = {
  "attestations": [],
  "auditEvents": [],
  "complianceCases": [
    {
      "business_event_refs": [
        "PO-YOCA-1001",
        "ORD-A-000001",
        "ORD-B-000001"
      ],
      "control_requirement_id": "CTRL-HVA-001",
      "id": "CASE-001",
      "opened_at": "2026-04-29T18:00:00Z",
      "reviewer": "riley.chen",
      "state": "open",
      "priority": "high",
      "summary": "High-value renewal with complete ticket, approval thread, and signed contract.",
      "title": "High-value approval complete"
    },
    {
      "business_event_refs": [
        "PO-YOCA-1002",
        "ORD-A-000002",
        "ORD-B-000002"
      ],
      "control_requirement_id": "CTRL-HVA-001",
      "id": "CASE-002",
      "opened_at": "2026-05-01T10:30:00Z",
      "reviewer": "samira.noor",
      "state": "open",
      "priority": "high",
      "summary": "High-value approval is missing the signed contract artifact required for publish.",
      "title": "High-value approval missing contract"
    },
    {
      "business_event_refs": [
        "PO-YOCA-1003",
        "ORD-A-000003",
        "ORD-B-000003"
      ],
      "control_requirement_id": "CTRL-HVA-001",
      "id": "CASE-003",
      "opened_at": "2026-05-02T09:40:00Z",
      "reviewer": "owen.brooks",
      "state": "in_review",
      "priority": "high",
      "summary": "High-value approval has complete artifacts but the approver title conflicts with the threshold rule.",
      "title": "High-value approval with authority conflict"
    },
    {
      "business_event_refs": [
        "PO-YOCA-1004",
        "ORD-A-000004",
        "ORD-B-000004"
      ],
      "control_requirement_id": "CTRL-SLA-001",
      "id": "CASE-004",
      "opened_at": "2026-05-05T08:30:00Z",
      "reviewer": "maya.fernandez",
      "state": "in_review",
      "priority": "high",
      "summary": "SLA breach case with complete notice and escalation trail.",
      "title": "SLA breach with documented escalation"
    },
    {
      "business_event_refs": [
        "PO-YOCA-1005",
        "ORD-A-000005",
        "ORD-B-000005"
      ],
      "control_requirement_id": "CTRL-SLA-001",
      "id": "CASE-005",
      "opened_at": "2026-05-06T09:45:00Z",
      "reviewer": "talia.ross",
      "state": "open",
      "priority": "medium",
      "summary": "SLA extension was accepted by the customer and documented before the window expired.",
      "title": "SLA extension with customer acceptance"
    },
    {
      "business_event_refs": [
        "PO-YOCA-1006",
        "ORD-A-000006",
        "ORD-B-000006"
      ],
      "control_requirement_id": "CTRL-SLA-001",
      "id": "CASE-006",
      "opened_at": "2026-05-03T10:30:00Z",
      "reviewer": "henry.kim",
      "state": "in_review",
      "priority": "high",
      "summary": "SLA breach lacks the required customer-notification artifact.",
      "title": "SLA breach missing customer notice"
    },
    {
      "business_event_refs": [
        "PO-YOCA-1007",
        "ORD-A-000007",
        "ORD-B-000007"
      ],
      "control_requirement_id": "CTRL-ASSIGN-001",
      "id": "CASE-007",
      "opened_at": "2026-05-07T09:00:00Z",
      "reviewer": "lina.alvarez",
      "state": "open",
      "priority": "medium",
      "summary": "Ownership mismatch resolved with note plus reviewer signoff.",
      "title": "Ownership conflict with valid signoff"
    },
    {
      "business_event_refs": [
        "PO-YOCA-1008",
        "ORD-A-000008",
        "ORD-B-000008"
      ],
      "control_requirement_id": "CTRL-ASSIGN-001",
      "id": "CASE-008",
      "opened_at": "2026-05-08T08:15:00Z",
      "reviewer": "riley.chen",
      "state": "in_review",
      "priority": "high",
      "summary": "Ownership conflict includes contradictory assignment notes that should surface as a reviewer conflict.",
      "title": "Ownership conflict with contradictory notes"
    },
    {
      "business_event_refs": [
        "PO-YOCA-1009",
        "ORD-A-000009",
        "ORD-B-000009"
      ],
      "control_requirement_id": "CTRL-HVA-001",
      "id": "CASE-009",
      "opened_at": "2026-05-09T12:00:00Z",
      "reviewer": "samira.noor",
      "state": "open",
      "priority": "high",
      "summary": "High-value approval with full evidence and an SLA-sensitive delivery date called out in the artifacts.",
      "title": "High-value approval tied to delivery deadline"
    },
    {
      "business_event_refs": [
        "PO-YOCA-1010",
        "ORD-A-000010",
        "ORD-B-000010"
      ],
      "control_requirement_id": "CTRL-ASSIGN-001",
      "id": "CASE-010",
      "opened_at": "2026-05-10T08:10:00Z",
      "reviewer": "maya.fernandez",
      "state": "open",
      "priority": "medium",
      "summary": "Ownership reassignment has a note but no reviewer signoff, so the evidence pack is incomplete.",
      "title": "Ownership conflict missing signoff"
    }
  ],
  "controlRequirements": [
    {
      "description": "Ownership reassignments must preserve the request ticket, assignment note, and reviewer signoff when the change crosses a queue boundary.",
      "id": "CTRL-ASSIGN-001",
      "policy_clause": "ASSIGN-2.x",
      "required_artifacts": [
        "request_ticket",
        "assignment_note",
        "manager_signoff"
      ]
    },
    {
      "description": "High-value commitments require the request ticket, approval thread, and signed contract before publication.",
      "id": "CTRL-HVA-001",
      "policy_clause": "HVA-1.x",
      "required_artifacts": [
        "request_ticket",
        "approval_thread",
        "signed_contract"
      ]
    },
    {
      "description": "SLA breaches need the originating ticket, customer-facing notice, and escalation evidence before publication.",
      "id": "CTRL-SLA-001",
      "policy_clause": "SLA-2.x",
      "required_artifacts": [
        "request_ticket",
        "customer_notification",
        "escalation_note"
      ]
    }
  ],
  "evidenceDocuments": [
    {
      "artifact_type": "request_ticket",
      "case_id": "CASE-001",
      "extracted_facts": {
        "caseId": "CASE-001",
        "details": {
          "customer": "North Harbor Mutual",
          "externalPo": "PO-YOCA-1001",
          "requestedAmountUsd": 48500,
          "requester": "dana.reed"
        },
        "openedAt": "2026-04-29T14:05:00Z",
        "sourceType": "ticket",
        "summary": "Renew catastrophe intake services for Q3 claims overflow",
        "ticketId": "TICKET-1001"
      },
      "file_path": "sample-data/evidence/ticket_case_001.txt",
      "id": "EVID-001",
      "raw_text": "Ticket ID: TICKET-1001\nCase ID: CASE-001\nSource Type: ticket\nOpened At: 2026-04-29T14:05:00Z\nSummary: Renew catastrophe intake services for Q3 claims overflow\nDetail: Customer: North Harbor Mutual\nDetail: External PO: PO-YOCA-1001\nDetail: Requested Amount USD: 48500\nDetail: Requester: dana.reed",
      "source_ref": "TICKET-1001",
      "source_type": "ticket",
      "uploaded_at": "2026-04-29T14:05:00Z"
    },
    {
      "artifact_type": "approval_thread",
      "case_id": "CASE-001",
      "extracted_facts": {
        "bodyLines": [
          "Finance reviewer Mia Clarke approved the spend at 16:19 UTC.",
          "Please attach the executed contract before publish.",
          "Control clause HVA-2.1 applies because the amount exceeds USD 25,000."
        ],
        "caseId": "CASE-001",
        "clauseIds": [
          "HVA-2.1"
        ],
        "messageId": "EMAIL-1001",
        "sentAt": "2026-04-29T16:20:00Z",
        "sourceType": "email",
        "subject": "Approval for PO-YOCA-1001"
      },
      "file_path": "sample-data/evidence/approval_email_case_001.txt",
      "id": "EVID-002",
      "raw_text": "Message ID: EMAIL-1001\nCase ID: CASE-001\nSource Type: email\nSent At: 2026-04-29T16:20:00Z\nSubject: Approval for PO-YOCA-1001\nBody:\nFinance reviewer Mia Clarke approved the spend at 16:19 UTC.\nPlease attach the executed contract before publish.\nControl clause HVA-2.1 applies because the amount exceeds USD 25,000.",
      "source_ref": "EMAIL-1001",
      "source_type": "email",
      "uploaded_at": "2026-04-29T16:20:00Z"
    },
    {
      "artifact_type": "signed_contract",
      "case_id": "CASE-001",
      "extracted_facts": {
        "caseId": "CASE-001",
        "capturedAt": "2026-04-29T17:40:00Z",
        "documentId": "PDF-1001",
        "extractedText": {
          "customer": "North Harbor Mutual",
          "signer": "Mia Clarke, Finance Reviewer",
          "effectiveDate": "2026-05-01",
          "totalContractValueUsd": 48500
        },
        "sourceType": "pdf-stub",
        "title": "Executed renewal summary"
      },
      "file_path": "sample-data/evidence/contract_case_001_pdf_stub.txt",
      "id": "EVID-003",
      "raw_text": "Document ID: PDF-1001\nCase ID: CASE-001\nSource Type: pdf-stub\nCaptured At: 2026-04-29T17:40:00Z\nTitle: Executed renewal summary\nExtracted Text:\nCustomer: North Harbor Mutual\nSigner: Mia Clarke, Finance Reviewer\nEffective Date: 2026-05-01\nTotal Contract Value USD: 48500",
      "source_ref": "PDF-1001",
      "source_type": "pdf-stub",
      "uploaded_at": "2026-04-29T17:40:00Z"
    },
    {
      "artifact_type": "request_ticket",
      "case_id": "CASE-002",
      "extracted_facts": {
        "caseId": "CASE-002",
        "details": {
          "customer": "Blue Orchard Assurance",
          "externalPo": "PO-YOCA-1002",
          "requestedAmountUsd": 61200,
          "requester": "amina.owens"
        },
        "openedAt": "2026-05-01T09:00:00Z",
        "sourceType": "ticket",
        "summary": "Approve vendor onboarding for specialty claims routing",
        "ticketId": "TICKET-1002"
      },
      "file_path": "sample-data/evidence/ticket_case_002.txt",
      "id": "EVID-004",
      "raw_text": "Ticket ID: TICKET-1002\nCase ID: CASE-002\nSource Type: ticket\nOpened At: 2026-05-01T09:00:00Z\nSummary: Approve vendor onboarding for specialty claims routing\nDetail: Customer: Blue Orchard Assurance\nDetail: External PO: PO-YOCA-1002\nDetail: Requested Amount USD: 61200\nDetail: Requester: amina.owens",
      "source_ref": "TICKET-1002",
      "source_type": "ticket",
      "uploaded_at": "2026-05-01T09:00:00Z"
    },
    {
      "artifact_type": "approval_thread",
      "case_id": "CASE-002",
      "extracted_facts": {
        "bodyLines": [
          "Reviewer Alec Morris approved the spend contingent on receiving the signed contract.",
          "The contract scan was not attached to the case before handoff."
        ],
        "caseId": "CASE-002",
        "clauseIds": [],
        "messageId": "EMAIL-1002",
        "sentAt": "2026-05-01T10:11:00Z",
        "sourceType": "email",
        "subject": "Approval for PO-YOCA-1002"
      },
      "file_path": "sample-data/evidence/approval_email_case_002.txt",
      "id": "EVID-005",
      "raw_text": "Message ID: EMAIL-1002\nCase ID: CASE-002\nSource Type: email\nSent At: 2026-05-01T10:11:00Z\nSubject: Approval for PO-YOCA-1002\nBody:\nReviewer Alec Morris approved the spend contingent on receiving the signed contract.\nThe contract scan was not attached to the case before handoff.",
      "source_ref": "EMAIL-1002",
      "source_type": "email",
      "uploaded_at": "2026-05-01T10:11:00Z"
    },
    {
      "artifact_type": "request_ticket",
      "case_id": "CASE-003",
      "extracted_facts": {
        "caseId": "CASE-003",
        "details": {
          "customer": "Summit Ledger Health",
          "externalPo": "PO-YOCA-1003",
          "requestedAmountUsd": 73000,
          "requester": "eli.stone"
        },
        "openedAt": "2026-05-02T08:35:00Z",
        "sourceType": "ticket",
        "summary": "Approve fraud-triage tooling expansion",
        "ticketId": "TICKET-1003"
      },
      "file_path": "sample-data/evidence/ticket_case_003.txt",
      "id": "EVID-006",
      "raw_text": "Ticket ID: TICKET-1003\nCase ID: CASE-003\nSource Type: ticket\nOpened At: 2026-05-02T08:35:00Z\nSummary: Approve fraud-triage tooling expansion\nDetail: Customer: Summit Ledger Health\nDetail: External PO: PO-YOCA-1003\nDetail: Requested Amount USD: 73000\nDetail: Requester: eli.stone",
      "source_ref": "TICKET-1003",
      "source_type": "ticket",
      "uploaded_at": "2026-05-02T08:35:00Z"
    },
    {
      "artifact_type": "approval_thread",
      "case_id": "CASE-003",
      "extracted_facts": {
        "bodyLines": [
          "Operations manager Ben Ortiz approved the request.",
          "Policy note: HVA-2.3 requires finance director approval above USD 50,000.",
          "Please confirm whether an exception memo exists."
        ],
        "caseId": "CASE-003",
        "clauseIds": [
          "HVA-2.3"
        ],
        "messageId": "EMAIL-1003",
        "sentAt": "2026-05-02T09:02:00Z",
        "sourceType": "email",
        "subject": "Approval for PO-YOCA-1003"
      },
      "file_path": "sample-data/evidence/approval_email_case_003.txt",
      "id": "EVID-007",
      "raw_text": "Message ID: EMAIL-1003\nCase ID: CASE-003\nSource Type: email\nSent At: 2026-05-02T09:02:00Z\nSubject: Approval for PO-YOCA-1003\nBody:\nOperations manager Ben Ortiz approved the request.\nPolicy note: HVA-2.3 requires finance director approval above USD 50,000.\nPlease confirm whether an exception memo exists.",
      "source_ref": "EMAIL-1003",
      "source_type": "email",
      "uploaded_at": "2026-05-02T09:02:00Z"
    },
    {
      "artifact_type": "signed_contract",
      "case_id": "CASE-003",
      "extracted_facts": {
        "caseId": "CASE-003",
        "capturedAt": "2026-05-02T09:30:00Z",
        "documentId": "PDF-1003",
        "extractedText": {
          "customer": "Summit Ledger Health",
          "signer": "Ben Ortiz, Operations Manager",
          "effectiveDate": "2026-05-03",
          "totalContractValueUsd": 73000
        },
        "sourceType": "pdf-stub",
        "title": "Executed expansion summary"
      },
      "file_path": "sample-data/evidence/contract_case_003_pdf_stub.txt",
      "id": "EVID-008",
      "raw_text": "Document ID: PDF-1003\nCase ID: CASE-003\nSource Type: pdf-stub\nCaptured At: 2026-05-02T09:30:00Z\nTitle: Executed expansion summary\nExtracted Text:\nCustomer: Summit Ledger Health\nSigner: Ben Ortiz, Operations Manager\nEffective Date: 2026-05-03\nTotal Contract Value USD: 73000",
      "source_ref": "PDF-1003",
      "source_type": "pdf-stub",
      "uploaded_at": "2026-05-02T09:30:00Z"
    },
    {
      "artifact_type": "request_ticket",
      "case_id": "CASE-004",
      "extracted_facts": {
        "caseId": "CASE-004",
        "details": {
          "customer": "Cinder Path Benefits",
          "externalPo": "PO-YOCA-1004",
          "slaWindowHours": 48,
          "owner": "maya.fernandez"
        },
        "openedAt": "2026-05-04T12:00:00Z",
        "sourceType": "ticket",
        "summary": "Claims-platform remediation delivery running behind SLA",
        "ticketId": "TICKET-1004"
      },
      "file_path": "sample-data/evidence/ticket_case_004.txt",
      "id": "EVID-009",
      "raw_text": "Ticket ID: TICKET-1004\nCase ID: CASE-004\nSource Type: ticket\nOpened At: 2026-05-04T12:00:00Z\nSummary: Claims-platform remediation delivery running behind SLA\nDetail: Customer: Cinder Path Benefits\nDetail: External PO: PO-YOCA-1004\nDetail: SLA Window Hours: 48\nDetail: Owner: maya.fernandez",
      "source_ref": "TICKET-1004",
      "source_type": "ticket",
      "uploaded_at": "2026-05-04T12:00:00Z"
    },
    {
      "artifact_type": "customer_notification",
      "case_id": "CASE-004",
      "extracted_facts": {
        "bodyLines": [
          "Customer contact was notified of the delay at 08:00 UTC.",
          "New target date proposed: 2026-05-07."
        ],
        "caseId": "CASE-004",
        "clauseIds": [],
        "messageId": "EMAIL-1004",
        "sentAt": "2026-05-05T08:00:00Z",
        "sourceType": "email",
        "subject": "SLA notice for PO-YOCA-1004"
      },
      "file_path": "sample-data/evidence/customer_notice_case_004.txt",
      "id": "EVID-010",
      "raw_text": "Message ID: EMAIL-1004\nCase ID: CASE-004\nSource Type: email\nSent At: 2026-05-05T08:00:00Z\nSubject: SLA notice for PO-YOCA-1004\nBody:\nCustomer contact was notified of the delay at 08:00 UTC.\nNew target date proposed: 2026-05-07.",
      "source_ref": "EMAIL-1004",
      "source_type": "email",
      "uploaded_at": "2026-05-05T08:00:00Z"
    },
    {
      "artifact_type": "escalation_note",
      "case_id": "CASE-004",
      "extracted_facts": {
        "bodyLines": [
          "Reviewer escalated the delay to the control owner within 25 minutes of the customer notice.",
          "SLA-3.1 satisfied: notify customer and escalate within one business day."
        ],
        "caseId": "CASE-004",
        "clauseIds": [
          "SLA-3.1"
        ],
        "messageId": "EMAIL-1005",
        "sentAt": "2026-05-05T08:25:00Z",
        "sourceType": "email",
        "subject": "Escalation note for PO-YOCA-1004"
      },
      "file_path": "sample-data/evidence/escalation_case_004.txt",
      "id": "EVID-011",
      "raw_text": "Message ID: EMAIL-1005\nCase ID: CASE-004\nSource Type: email\nSent At: 2026-05-05T08:25:00Z\nSubject: Escalation note for PO-YOCA-1004\nBody:\nReviewer escalated the delay to the control owner within 25 minutes of the customer notice.\nSLA-3.1 satisfied: notify customer and escalate within one business day.",
      "source_ref": "EMAIL-1005",
      "source_type": "email",
      "uploaded_at": "2026-05-05T08:25:00Z"
    },
    {
      "artifact_type": "request_ticket",
      "case_id": "CASE-005",
      "extracted_facts": {
        "caseId": "CASE-005",
        "details": {
          "customer": "Silver Beacon Risk",
          "externalPo": "PO-YOCA-1005",
          "slaWindowHours": 48
        },
        "openedAt": "2026-05-06T09:10:00Z",
        "sourceType": "ticket",
        "summary": "Customer approved due-date extension after carrier outage",
        "ticketId": "TICKET-1006"
      },
      "file_path": "sample-data/evidence/ticket_case_005.txt",
      "id": "EVID-012",
      "raw_text": "Ticket ID: TICKET-1006\nCase ID: CASE-005\nSource Type: ticket\nOpened At: 2026-05-06T09:10:00Z\nSummary: Customer approved due-date extension after carrier outage\nDetail: Customer: Silver Beacon Risk\nDetail: External PO: PO-YOCA-1005\nDetail: SLA Window Hours: 48\nDetail: Carrier outage impacted downstream handoff.",
      "source_ref": "TICKET-1006",
      "source_type": "ticket",
      "uploaded_at": "2026-05-06T09:10:00Z"
    },
    {
      "artifact_type": "customer_notification",
      "case_id": "CASE-005",
      "extracted_facts": {
        "bodyLines": [
          "Customer acknowledged the date change from 2026-05-08 to 2026-05-10.",
          "Reviewer logged the change before the SLA window expired."
        ],
        "caseId": "CASE-005",
        "clauseIds": [],
        "messageId": "EMAIL-1006",
        "sentAt": "2026-05-06T09:20:00Z",
        "sourceType": "email",
        "subject": "Customer approval for PO-YOCA-1005"
      },
      "file_path": "sample-data/evidence/customer_notice_case_005.txt",
      "id": "EVID-013",
      "raw_text": "Message ID: EMAIL-1006\nCase ID: CASE-005\nSource Type: email\nSent At: 2026-05-06T09:20:00Z\nSubject: Customer approval for PO-YOCA-1005\nBody:\nCustomer acknowledged the date change from 2026-05-08 to 2026-05-10.\nReviewer logged the change before the SLA window expired.",
      "source_ref": "EMAIL-1006",
      "source_type": "email",
      "uploaded_at": "2026-05-06T09:20:00Z"
    },
    {
      "artifact_type": "escalation_note",
      "case_id": "CASE-005",
      "extracted_facts": {
        "bodyLines": [
          "No manager escalation required because the customer accepted the extension within the control window.",
          "SLA-2.2 exception path documented."
        ],
        "caseId": "CASE-005",
        "clauseIds": [
          "SLA-2.2"
        ],
        "messageId": "EMAIL-1007",
        "sentAt": "2026-05-06T09:40:00Z",
        "sourceType": "email",
        "subject": "Internal note for PO-YOCA-1005"
      },
      "file_path": "sample-data/evidence/escalation_case_005.txt",
      "id": "EVID-014",
      "raw_text": "Message ID: EMAIL-1007\nCase ID: CASE-005\nSource Type: email\nSent At: 2026-05-06T09:40:00Z\nSubject: Internal note for PO-YOCA-1005\nBody:\nNo manager escalation required because the customer accepted the extension within the control window.\nSLA-2.2 exception path documented.",
      "source_ref": "EMAIL-1007",
      "source_type": "email",
      "uploaded_at": "2026-05-06T09:40:00Z"
    },
    {
      "artifact_type": "request_ticket",
      "case_id": "CASE-006",
      "extracted_facts": {
        "caseId": "CASE-006",
        "details": {
          "customer": "Maple Radius Underwriting",
          "externalPo": "PO-YOCA-1006",
          "slaWindowHours": 24
        },
        "openedAt": "2026-05-03T07:00:00Z",
        "sourceType": "ticket",
        "summary": "Overdue claims export with no outbound notice logged",
        "ticketId": "TICKET-1007"
      },
      "file_path": "sample-data/evidence/ticket_case_006.txt",
      "id": "EVID-015",
      "raw_text": "Ticket ID: TICKET-1007\nCase ID: CASE-006\nSource Type: ticket\nOpened At: 2026-05-03T07:00:00Z\nSummary: Overdue claims export with no outbound notice logged\nDetail: Customer: Maple Radius Underwriting\nDetail: External PO: PO-YOCA-1006\nDetail: SLA Window Hours: 24\nDetail: Reviewer could not find proof of customer communication.",
      "source_ref": "TICKET-1007",
      "source_type": "ticket",
      "uploaded_at": "2026-05-03T07:00:00Z"
    },
    {
      "artifact_type": "escalation_note",
      "case_id": "CASE-006",
      "extracted_facts": {
        "bodyLines": [
          "Operations lead acknowledged the missed SLA.",
          "Customer notice was referenced verbally but not attached to the case."
        ],
        "caseId": "CASE-006",
        "clauseIds": [],
        "messageId": "EMAIL-1008",
        "sentAt": "2026-05-03T10:10:00Z",
        "sourceType": "email",
        "subject": "Escalation for PO-YOCA-1006"
      },
      "file_path": "sample-data/evidence/escalation_case_006.txt",
      "id": "EVID-016",
      "raw_text": "Message ID: EMAIL-1008\nCase ID: CASE-006\nSource Type: email\nSent At: 2026-05-03T10:10:00Z\nSubject: Escalation for PO-YOCA-1006\nBody:\nOperations lead acknowledged the missed SLA.\nCustomer notice was referenced verbally but not attached to the case.",
      "source_ref": "EMAIL-1008",
      "source_type": "email",
      "uploaded_at": "2026-05-03T10:10:00Z"
    },
    {
      "artifact_type": "request_ticket",
      "case_id": "CASE-007",
      "extracted_facts": {
        "caseId": "CASE-007",
        "details": {
          "customer": "Anchor Elm Coverage",
          "externalPo": "PO-YOCA-1007",
          "systemAOwner": "owen.brooks",
          "systemBOwner": "maya.fernandez"
        },
        "openedAt": "2026-05-07T08:12:00Z",
        "sourceType": "ticket",
        "summary": "Ownership mismatch after shift handoff",
        "ticketId": "TICKET-1008"
      },
      "file_path": "sample-data/evidence/ticket_case_007.txt",
      "id": "EVID-017",
      "raw_text": "Ticket ID: TICKET-1008\nCase ID: CASE-007\nSource Type: ticket\nOpened At: 2026-05-07T08:12:00Z\nSummary: Ownership mismatch after shift handoff\nDetail: Customer: Anchor Elm Coverage\nDetail: External PO: PO-YOCA-1007\nDetail: System A owner: owen.brooks\nDetail: System B owner: maya.fernandez",
      "source_ref": "TICKET-1008",
      "source_type": "ticket",
      "uploaded_at": "2026-05-07T08:12:00Z"
    },
    {
      "artifact_type": "assignment_note",
      "case_id": "CASE-007",
      "extracted_facts": {
        "bodyLines": [
          "Analyst note confirms the case should sit with maya.fernandez after the 08:30 UTC rotation.",
          "Assignment policy ASSIGN-2.2 triggered because the customer is in EU-DACH."
        ],
        "caseId": "CASE-007",
        "clauseIds": [
          "ASSIGN-2.2"
        ],
        "messageId": "EMAIL-1009",
        "sentAt": "2026-05-07T08:40:00Z",
        "sourceType": "email",
        "subject": "Assignment clarification for PO-YOCA-1007"
      },
      "file_path": "sample-data/evidence/assignment_case_007.txt",
      "id": "EVID-018",
      "raw_text": "Message ID: EMAIL-1009\nCase ID: CASE-007\nSource Type: email\nSent At: 2026-05-07T08:40:00Z\nSubject: Assignment clarification for PO-YOCA-1007\nBody:\nAnalyst note confirms the case should sit with maya.fernandez after the 08:30 UTC rotation.\nAssignment policy ASSIGN-2.2 triggered because the customer is in EU-DACH.",
      "source_ref": "EMAIL-1009",
      "source_type": "email",
      "uploaded_at": "2026-05-07T08:40:00Z"
    },
    {
      "artifact_type": "manager_signoff",
      "case_id": "CASE-007",
      "extracted_facts": {
        "bodyLines": [
          "Reviewer Priya Holt approved the reassignment within the 24-hour window.",
          "Assignment rule ASSIGN-3.1 satisfied."
        ],
        "caseId": "CASE-007",
        "clauseIds": [
          "ASSIGN-3.1"
        ],
        "messageId": "EMAIL-1010",
        "sentAt": "2026-05-07T08:50:00Z",
        "sourceType": "email",
        "subject": "Manager signoff for PO-YOCA-1007"
      },
      "file_path": "sample-data/evidence/manager_signoff_case_007.txt",
      "id": "EVID-019",
      "raw_text": "Message ID: EMAIL-1010\nCase ID: CASE-007\nSource Type: email\nSent At: 2026-05-07T08:50:00Z\nSubject: Manager signoff for PO-YOCA-1007\nBody:\nReviewer Priya Holt approved the reassignment within the 24-hour window.\nAssignment rule ASSIGN-3.1 satisfied.",
      "source_ref": "EMAIL-1010",
      "source_type": "email",
      "uploaded_at": "2026-05-07T08:50:00Z"
    },
    {
      "artifact_type": "request_ticket",
      "case_id": "CASE-008",
      "extracted_facts": {
        "caseId": "CASE-008",
        "details": {
          "customer": "Granite Field Assurance",
          "externalPo": "PO-YOCA-1008",
          "systemAOwner": "samira.noor",
          "systemBOwner": "henry.kim"
        },
        "openedAt": "2026-05-08T07:55:00Z",
        "sourceType": "ticket",
        "summary": "Ownership mismatch after weekend queue rollover",
        "ticketId": "TICKET-1009"
      },
      "file_path": "sample-data/evidence/ticket_case_008.txt",
      "id": "EVID-020",
      "raw_text": "Ticket ID: TICKET-1009\nCase ID: CASE-008\nSource Type: ticket\nOpened At: 2026-05-08T07:55:00Z\nSummary: Ownership mismatch after weekend queue rollover\nDetail: Customer: Granite Field Assurance\nDetail: External PO: PO-YOCA-1008\nDetail: System A owner: samira.noor\nDetail: System B owner: henry.kim",
      "source_ref": "TICKET-1009",
      "source_type": "ticket",
      "uploaded_at": "2026-05-08T07:55:00Z"
    },
    {
      "artifact_type": "assignment_note",
      "case_id": "CASE-008",
      "extracted_facts": {
        "bodyLines": [
          "System A states samira.noor retained ownership because the queue was reopened.",
          "System B states henry.kim accepted handoff at 07:40 UTC."
        ],
        "caseId": "CASE-008",
        "clauseIds": [],
        "messageId": "EMAIL-1011",
        "sentAt": "2026-05-08T08:05:00Z",
        "sourceType": "email",
        "subject": "System A note for PO-YOCA-1008"
      },
      "file_path": "sample-data/evidence/assignment_case_008.txt",
      "id": "EVID-021",
      "raw_text": "Message ID: EMAIL-1011\nCase ID: CASE-008\nSource Type: email\nSent At: 2026-05-08T08:05:00Z\nSubject: System A note for PO-YOCA-1008\nBody:\nSystem A states samira.noor retained ownership because the queue was reopened.\nSystem B states henry.kim accepted handoff at 07:40 UTC.",
      "source_ref": "EMAIL-1011",
      "source_type": "email",
      "uploaded_at": "2026-05-08T08:05:00Z"
    },
    {
      "artifact_type": "manager_signoff",
      "case_id": "CASE-008",
      "extracted_facts": {
        "bodyLines": [
          "Manager review paused because the two ownership notes contradict one another.",
          "Reviewer must resolve the conflict before publish."
        ],
        "caseId": "CASE-008",
        "clauseIds": [],
        "messageId": "EMAIL-1012",
        "sentAt": "2026-05-08T08:10:00Z",
        "sourceType": "email",
        "subject": "Manager review for PO-YOCA-1008"
      },
      "file_path": "sample-data/evidence/manager_signoff_case_008.txt",
      "id": "EVID-022",
      "raw_text": "Message ID: EMAIL-1012\nCase ID: CASE-008\nSource Type: email\nSent At: 2026-05-08T08:10:00Z\nSubject: Manager review for PO-YOCA-1008\nBody:\nManager review paused because the two ownership notes contradict one another.\nReviewer must resolve the conflict before publish.",
      "source_ref": "EMAIL-1012",
      "source_type": "email",
      "uploaded_at": "2026-05-08T08:10:00Z"
    },
    {
      "artifact_type": "request_ticket",
      "case_id": "CASE-009",
      "extracted_facts": {
        "caseId": "CASE-009",
        "details": {
          "customer": "Lattice Harbor Mutual",
          "externalPo": "PO-YOCA-1009",
          "requestedAmountUsd": 55000
        },
        "openedAt": "2026-05-09T11:00:00Z",
        "sourceType": "ticket",
        "summary": "Approve escalation analytics renewal before deadline",
        "ticketId": "TICKET-1010"
      },
      "file_path": "sample-data/evidence/ticket_case_009.txt",
      "id": "EVID-023",
      "raw_text": "Ticket ID: TICKET-1010\nCase ID: CASE-009\nSource Type: ticket\nOpened At: 2026-05-09T11:00:00Z\nSummary: Approve escalation analytics renewal before deadline\nDetail: Customer: Lattice Harbor Mutual\nDetail: External PO: PO-YOCA-1009\nDetail: Requested Amount USD: 55000\nDetail: Ticket references SLA-sensitive delivery on 2026-05-14.",
      "source_ref": "TICKET-1010",
      "source_type": "ticket",
      "uploaded_at": "2026-05-09T11:00:00Z"
    },
    {
      "artifact_type": "approval_thread",
      "case_id": "CASE-009",
      "extracted_facts": {
        "bodyLines": [
          "Finance director Irene Walsh approved the renewal and noted the delivery deadline risk.",
          "Reviewer should confirm the contract dates match the requested service window."
        ],
        "caseId": "CASE-009",
        "clauseIds": [],
        "messageId": "EMAIL-1013",
        "sentAt": "2026-05-09T11:22:00Z",
        "sourceType": "email",
        "subject": "Approval for PO-YOCA-1009"
      },
      "file_path": "sample-data/evidence/approval_email_case_009.txt",
      "id": "EVID-024",
      "raw_text": "Message ID: EMAIL-1013\nCase ID: CASE-009\nSource Type: email\nSent At: 2026-05-09T11:22:00Z\nSubject: Approval for PO-YOCA-1009\nBody:\nFinance director Irene Walsh approved the renewal and noted the delivery deadline risk.\nReviewer should confirm the contract dates match the requested service window.",
      "source_ref": "EMAIL-1013",
      "source_type": "email",
      "uploaded_at": "2026-05-09T11:22:00Z"
    },
    {
      "artifact_type": "signed_contract",
      "case_id": "CASE-009",
      "extracted_facts": {
        "caseId": "CASE-009",
        "capturedAt": "2026-05-09T11:45:00Z",
        "documentId": "PDF-1009",
        "extractedText": {
          "customer": "Lattice Harbor Mutual",
          "signer": "Irene Walsh, Finance Director",
          "effectiveDate": "2026-05-10",
          "deliveryMilestone": "2026-05-14"
        },
        "sourceType": "pdf-stub",
        "title": "Executed renewal with delivery checkpoint"
      },
      "file_path": "sample-data/evidence/contract_case_009_pdf_stub.txt",
      "id": "EVID-025",
      "raw_text": "Document ID: PDF-1009\nCase ID: CASE-009\nSource Type: pdf-stub\nCaptured At: 2026-05-09T11:45:00Z\nTitle: Executed renewal with delivery checkpoint\nExtracted Text:\nCustomer: Lattice Harbor Mutual\nSigner: Irene Walsh, Finance Director\nEffective Date: 2026-05-10\nDelivery Milestone: 2026-05-14",
      "source_ref": "PDF-1009",
      "source_type": "pdf-stub",
      "uploaded_at": "2026-05-09T11:45:00Z"
    },
    {
      "artifact_type": "request_ticket",
      "case_id": "CASE-010",
      "extracted_facts": {
        "caseId": "CASE-010",
        "details": {
          "customer": "Bright Forge Claims",
          "externalPo": "PO-YOCA-1010",
          "systemAOwner": "noah.singh",
          "systemBOwner": "talia.ross"
        },
        "openedAt": "2026-05-10T07:45:00Z",
        "sourceType": "ticket",
        "summary": "Ownership mismatch with no manager signoff attached",
        "ticketId": "TICKET-1011"
      },
      "file_path": "sample-data/evidence/ticket_case_010.txt",
      "id": "EVID-026",
      "raw_text": "Ticket ID: TICKET-1011\nCase ID: CASE-010\nSource Type: ticket\nOpened At: 2026-05-10T07:45:00Z\nSummary: Ownership mismatch with no manager signoff attached\nDetail: Customer: Bright Forge Claims\nDetail: External PO: PO-YOCA-1010\nDetail: System A owner: noah.singh\nDetail: System B owner: talia.ross",
      "source_ref": "TICKET-1011",
      "source_type": "ticket",
      "uploaded_at": "2026-05-10T07:45:00Z"
    },
    {
      "artifact_type": "assignment_note",
      "case_id": "CASE-010",
      "extracted_facts": {
        "bodyLines": [
          "Analyst handoff note suggests talia.ross should take ownership.",
          "No reviewer signoff was attached before the queue reopened."
        ],
        "caseId": "CASE-010",
        "clauseIds": [],
        "messageId": "EMAIL-1014",
        "sentAt": "2026-05-10T08:00:00Z",
        "sourceType": "email",
        "subject": "Assignment note for PO-YOCA-1010"
      },
      "file_path": "sample-data/evidence/assignment_case_010.txt",
      "id": "EVID-027",
      "raw_text": "Message ID: EMAIL-1014\nCase ID: CASE-010\nSource Type: email\nSent At: 2026-05-10T08:00:00Z\nSubject: Assignment note for PO-YOCA-1010\nBody:\nAnalyst handoff note suggests talia.ross should take ownership.\nNo reviewer signoff was attached before the queue reopened.",
      "source_ref": "EMAIL-1014",
      "source_type": "email",
      "uploaded_at": "2026-05-10T08:00:00Z"
    }
  ],
  "evidenceRequests": [],
  "findings": [
    {
      "case_id": "CASE-001",
      "citations": [
        "EVID-001",
        "EVID-002",
        "EVID-003"
      ],
      "claim": "The high-value approval is supported by the request ticket, approval thread, and signed contract.",
      "confidence": "supported",
      "conflicts": [],
      "id": "FIND-001",
      "missing_evidence": []
    },
    {
      "case_id": "CASE-002",
      "citations": [],
      "claim": "",
      "confidence": "insufficient evidence",
      "conflicts": [],
      "id": "FIND-002",
      "missing_evidence": [
        "signed_contract"
      ]
    },
    {
      "case_id": "CASE-003",
      "citations": [
        "EVID-006",
        "EVID-007",
        "EVID-008"
      ],
      "claim": "The high-value approval is supported by the request ticket, approval thread, and signed contract. Reviewer attention is still required for: approval_authority_below_threshold.",
      "confidence": "mixed",
      "conflicts": [
        "approval_authority_below_threshold"
      ],
      "id": "FIND-003",
      "missing_evidence": []
    },
    {
      "case_id": "CASE-004",
      "citations": [
        "EVID-009",
        "EVID-010",
        "EVID-011"
      ],
      "claim": "The SLA exception is documented with the originating ticket, customer communication, and escalation evidence.",
      "confidence": "supported",
      "conflicts": [],
      "id": "FIND-004",
      "missing_evidence": []
    },
    {
      "case_id": "CASE-005",
      "citations": [
        "EVID-012",
        "EVID-013",
        "EVID-014"
      ],
      "claim": "The SLA exception is documented with the originating ticket, customer communication, and escalation evidence.",
      "confidence": "supported",
      "conflicts": [],
      "id": "FIND-005",
      "missing_evidence": []
    },
    {
      "case_id": "CASE-006",
      "citations": [],
      "claim": "",
      "confidence": "insufficient evidence",
      "conflicts": [],
      "id": "FIND-006",
      "missing_evidence": [
        "customer_notification"
      ]
    },
    {
      "case_id": "CASE-007",
      "citations": [
        "EVID-017",
        "EVID-018",
        "EVID-019"
      ],
      "claim": "The ownership reassignment is supported by the ticket, assignment narrative, and reviewer signoff.",
      "confidence": "supported",
      "conflicts": [],
      "id": "FIND-007",
      "missing_evidence": []
    },
    {
      "case_id": "CASE-008",
      "citations": [
        "EVID-020",
        "EVID-021",
        "EVID-022"
      ],
      "claim": "The ownership reassignment is supported by the ticket, assignment narrative, and reviewer signoff. Reviewer attention is still required for: ownership_notes_conflict.",
      "confidence": "mixed",
      "conflicts": [
        "ownership_notes_conflict"
      ],
      "id": "FIND-008",
      "missing_evidence": []
    },
    {
      "case_id": "CASE-009",
      "citations": [
        "EVID-023",
        "EVID-024",
        "EVID-025"
      ],
      "claim": "The high-value approval is supported by the request ticket, approval thread, and signed contract.",
      "confidence": "supported",
      "conflicts": [],
      "id": "FIND-009",
      "missing_evidence": []
    },
    {
      "case_id": "CASE-010",
      "citations": [],
      "claim": "",
      "confidence": "insufficient evidence",
      "conflicts": [],
      "id": "FIND-010",
      "missing_evidence": [
        "manager_signoff"
      ]
    }
  ],
  "remediationTasks": [],
  "reviewerDecisions": []
} satisfies FixtureBundle;
