export type UserRole =
  | 'OFFICER'
  | 'SUPERVISOR'
  | 'COMMANDER'
  | 'FINANCE'
  | 'ADMIN';

export type CaseStatus =
  | 'DRAFT'
  | 'NOTICE_ISSUED'
  | 'EXPLANATION_RECEIVED'
  | 'RETURNED_FOR_REVISION'
  | 'ORDER_ISSUED'
  | 'INSTALLMENT_ACTIVE'
  | 'PENDING_PROSECUTION_APPROVAL'
  | 'PAID_CLOSED'
  | 'DISMISSED'
  | 'CANCELLED'
  | 'REFERRED_PROSECUTOR';

export type ApprovalStepStatus =
  | 'WAITING'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED_BY_PAYMENT';

export type TicketType = 'ON_SITE' | 'POSTAL_CAMERA';

export type DocumentType =
  | 'PHN_1'
  | 'PHN_2_1'
  | 'EXPLANATION_RECEIPT'
  | 'PROSECUTION_SUMMARY'
  | 'PAYMENT_RECEIPT';

export interface UserProfile {
  id: string;
  officerCode: string;
  fullName: string;
  rank: string;
  role: UserRole;
  stationId: string;
  stationName: string;
  province: string;
}

export interface PoliceStation {
  id: string;
  code: string;
  name: string;
  province: string;
  address?: string | null;
  phone?: string | null;
}

export interface FineCaseListItem {
  id: string;
  caseNumber: string;
  ptmTicketNo: string | null;
  ticketType: TicketType;
  offenseCode: string;
  offenseTitle: string;
  offenseLawSection: string;
  licensePlate: string;
  vehicleType: string;
  incidentAt: string;
  location: string;
  fineAmount: number;
  status: CaseStatus;
  explanationDueAt: string | null;
  paymentDueAt: string | null;
  installmentRequestStatus?: string | null;
  prosecutorRefNo: string | null;
  station: PoliceStation;
  officer: {
    id: string;
    officerCode: string;
    rank: string;
    fullName: string;
  };
  accused: {
    id: string;
    nationalIdMasked: string;
    fullName: string;
    phone: string | null;
  } | null;
  _count?: {
    evidences: number;
  };
  approvalSteps?: Array<{
    id: string;
    round: number;
    stepOrder: number;
    requiredRole: UserRole;
    stepTitle: string;
    status: ApprovalStepStatus;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface ProsecutionApprovalStep {
  id: string;
  round: number;
  stepOrder: number;
  requiredRole: UserRole;
  stepTitle: string;
  status: ApprovalStepStatus;
  comment: string | null;
  decidedAt: string | null;
  createdAt: string;
  decidedBy: {
    id: string;
    rank: string;
    fullName: string;
    officerCode: string;
  } | null;
}

export interface CaseEvidence {
  id: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  caption: string | null;
  capturedAt: string | null;
  source?: string;
  uploadedAt: string;
  uploadedBy: {
    id: string;
    rank: string;
    fullName: string;
    officerCode: string;
  } | null;
}

export interface CaseDocument {
  id: string;
  docType: DocumentType;
  docNumber: string;
  version: number;
  verificationCode: string | null;
  payloadJson: string;
  issuedAt: string;
  issuedBy: {
    id: string;
    rank: string;
    fullName: string;
    officerCode: string;
  };
}

export interface PaymentRecord {
  id: string;
  paymentType: 'FULL' | 'INSTALLMENT';
  installmentNo: number;
  totalInstallments: number;
  amount: number;
  status: string;
  referenceNo: string;
  receiptVerificationCode?: string | null;
  note: string | null;
  paidAt: string;
  recordedBy: {
    id: string;
    rank: string;
    fullName: string;
  };
}

export interface InstallmentScheduleItem {
  id: string;
  installmentNo: number;
  dueDate: string;
  amount: number;
  status: string;
  paidAt: string | null;
}

export interface AuditLogItem {
  id: string;
  action: string;
  beforeJson: string | null;
  afterJson: string | null;
  ipAddress: string | null;
  createdAt: string;
  actor: {
    id: string;
    rank: string;
    fullName: string;
    officerCode: string;
  } | null;
}

export interface FineCaseDetail extends FineCaseListItem {
  noticeIssuedAt: string | null;
  noticeDeliveredAt?: string | null;
  prescriptionDueAt?: string | null;
  explanationText: string | null;
  explanationAt: string | null;
  orderIssuedAt: string | null;
  orderDeliveredAt?: string | null;
  postalTrackingNo?: string | null;
  dismissReason: string | null;
  installmentRequestMonths?: number | null;
  installmentRequestStatus?: string | null;
  installmentRequestNote: string | null;
  installmentDecisionNote?: string | null;
  revisionReason: string | null;
  revisionReturnedAt: string | null;
  revisionPreviousStatus: CaseStatus | null;
  revisionReturnedBy: {
    id: string;
    officerCode: string;
    rank: string;
    fullName: string;
  } | null;
  prosecutorNotes: string | null;
  referredAt: string | null;
  accused: {
    id: string;
    nationalIdMasked: string;
    fullName: string;
    address: string;
    phone: string | null;
  } | null;
  documents: CaseDocument[];
  evidences: CaseEvidence[];
  payments: PaymentRecord[];
  installments?: InstallmentScheduleItem[];
  approvalSteps: ProsecutionApprovalStep[];
  auditLogs: AuditLogItem[];
}

export interface PaginatedCasesResponse {
  items: FineCaseListItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface DashboardTaskItem {
  key: string;
  label: string;
  count: number;
  description: string;
  to: string;
  tone: 'crimson' | 'amber' | 'indigo' | 'navy' | 'emerald';
}

export interface DashboardSummary {
  totalCases: number;
  statusCounts: Record<CaseStatus, number>;
  totalFineAmount: number;
  totalCollectedAmount: number;
  urgentCases: Array<{
    id: string;
    caseNumber: string;
    licensePlate: string;
    accusedName: string;
    status: CaseStatus;
    dueDate: string;
    alertType:
      | 'EXPLANATION_DUE_SOON'
      | 'PAYMENT_OVERDUE'
      | 'PRESCRIPTION_EXPIRING';
  }>;
  myTasks?: DashboardTaskItem[];
  recentCases: Array<{
    id: string;
    caseNumber: string;
    licensePlate: string;
    offenseTitle: string;
    fineAmount: number;
    status: CaseStatus;
    accusedName: string;
    updatedAt: string;
  }>;
}

export interface OfficerDirectoryItem {
  id: string;
  officerCode: string;
  rank: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  station: PoliceStation;
  createdAt: string;
}

export interface StationDirectoryItem extends PoliceStation {
  createdAt: string;
  _count: {
    users: number;
    cases: number;
  };
}

export interface OffenseCatalogItem {
  id: string;
  code: string;
  title: string;
  lawSection: string;
  defaultFine: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GlobalAuditLogItem {
  id: string;
  action: string;
  beforeJson: string | null;
  afterJson: string | null;
  ipAddress: string | null;
  createdAt: string;
  actor: {
    id: string;
    officerCode: string;
    rank: string;
    fullName: string;
    role: UserRole;
  } | null;
  case: {
    id: string;
    caseNumber: string;
  } | null;
}

export interface GlobalAuditLogsResponse {
  items: GlobalAuditLogItem[];
  actions: string[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ReportSummaryResponse {
  overview: {
    totalCases: number;
    totalFineAmount: number;
    collectibleFineAmount?: number;
    totalCollectedAmount: number;
    collectionRatePercent: number;
    paidClosedCount: number;
    pendingApprovalCount: number;
    referredProsecutorCount: number;
    returnedForRevisionCount: number;
  };
  statusCounts: Record<CaseStatus, number>;
  byStation: Array<{
    stationId: string;
    stationCode: string;
    stationName: string;
    province: string;
    totalCases: number;
    paidClosed: number;
    dismissed: number;
    pendingProsecution: number;
    referredProsecutor: number;
    returnedForRevision: number;
    totalFineAmount: number;
    collectedAmount: number;
  }>;
  byOffense: Array<{
    offenseCode: string;
    offenseTitle: string;
    caseCount: number;
    totalFineAmount: number;
  }>;
}

export interface NotificationItem {
  id: string;
  caseId: string;
  caseNumber: string;
  title: string;
  description: string;
  severity: 'HIGH' | 'MEDIUM';
  createdAt: string;
}

export interface NotificationListResponse {
  unreadCount: number;
  items: NotificationItem[];
}

export interface CitizenCaseView {
  id: string;
  caseNumber: string;
  ptmTicketNo: string | null;
  offenseTitle: string;
  offenseLawSection: string;
  licensePlate: string;
  incidentAt: string;
  prescriptionDueAt?: string | null;
  location: string;
  fineAmount: number;
  paidTotal: number;
  remainingFine: number;
  nextInstallmentAmount?: number | null;
  status: CaseStatus;
  noticeDeliveredAt?: string | null;
  orderDeliveredAt?: string | null;
  postalTrackingNo?: string | null;
  dismissReason?: string | null;
  prosecutorRefNo?: string | null;
  explanationDueAt: string | null;
  explanationText: string | null;
  explanationAt: string | null;
  paymentDueAt: string | null;
  installmentRequestMonths?: number | null;
  installmentRequestStatus?: string | null;
  installmentRequestNote: string | null;
  installmentDecisionNote?: string | null;
  station: {
    name: string;
    province: string;
    code: string;
    address?: string | null;
    phone?: string | null;
  };
  accused: {
    fullName: string;
    nationalIdMasked: string;
  } | null;
  documents: Array<{
    id: string;
    docType: DocumentType;
    docNumber: string;
    version: number;
    verificationCode: string | null;
    payloadJson?: string;
    issuedAt: string;
    issuedBy?: {
      rank: string;
      fullName: string;
    };
  }>;
  payments: Array<{
    id: string;
    amount: number;
    paymentType: string;
    installmentNo?: number;
    totalInstallments?: number;
    referenceNo: string;
    receiptVerificationCode?: string | null;
    paidAt: string;
    recordedBy?: {
      rank: string;
      fullName: string;
    };
  }>;
  installments?: InstallmentScheduleItem[];
  officerEvidences?: Array<{
    id: string;
    originalName: string;
    caption: string | null;
    capturedAt?: string | null;
    uploadedAt: string;
    source: string;
  }>;
  citizenEvidences?: Array<{
    id: string;
    originalName: string;
    caption: string | null;
    uploadedAt: string;
    source: string;
  }>;
  promptPayPayload: string;
}

export interface VerifiedDocumentResponse {
  valid: boolean;
  verificationCode: string;
  docType: DocumentType;
  docNumber: string;
  version: number;
  latestVersion?: number;
  hasNewerVersion?: boolean;
  issuedAt: string;
  issuedBy: string;
  caseNumber: string;
  caseStatus: CaseStatus;
  licensePlate: string;
  fineAmount: number;
  paidAmount?: number;
  paymentType?: string;
  installmentNo?: number;
  totalInstallments?: number;
  stationName: string;
  province: string;
}
