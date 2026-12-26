import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  FileText,
  Gavel,
  MessageSquareText,
  Pencil,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import {
  CaseDocument,
  CaseStatus,
  FineCaseDetail,
} from '../../shared/types/domain';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { DocumentPreviewModal } from '../documents/DocumentPreviewModal';
import { ProsecutionApprovalPanel } from './ProsecutionApprovalPanel';
import { EditCaseModal } from './EditCaseModal';
import { CaseActionModal, CaseActionModalType } from './CaseActionModal';
import { CaseDetailTab, CaseTabsContent } from './CaseTabsContent';
import { formatThaiDateTime } from '../../shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { hasPermission } from '../../shared/constants/permissions';

const WORKFLOW_STEPS: Array<{ status: CaseStatus; label: string }> = [
  { status: 'DRAFT', label: '1. ร่างสำนวน' },
  { status: 'NOTICE_ISSUED', label: '2. ออก พหน.1' },
  { status: 'EXPLANATION_RECEIVED', label: '3. รับคำชี้แจง' },
  { status: 'ORDER_ISSUED', label: '4. ออก พหน.2-1' },
  { status: 'PAID_CLOSED', label: '5. ปิดคดี/ส่งอัยการ' },
];

export function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<CaseDetailTab>('info');
  const [actionModal, setActionModal] = useState<CaseActionModalType>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<CaseDocument | null>(null);

  const {
    data: fineCase,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['case-detail', id],
    queryFn: () => apiFetch<FineCaseDetail>(`/cases/${id}`),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        กำลังโหลดข้อมูลสำนวน...
      </div>
    );
  }

  if (error || !fineCase) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
        ไม่พบสำนวนที่ระบุ หรือท่านไม่มีสิทธิ์เข้าถึงสำนวนนี้
      </div>
    );
  }

  const paidTotal = fineCase.payments.reduce((sum, p) => sum + p.amount, 0);
  const remainingFine = Math.max(0, fineCase.fineAmount - paidTotal);

  const canEditCase = hasPermission(user?.role, 'CASE_EDIT');
  const canReturnRevision =
    hasPermission(user?.role, 'CASE_RETURN_REVISION') &&
    user?.role === 'SUPERVISOR';
  const canIssueNotice = hasPermission(user?.role, 'NOTICE_ISSUE');
  const canRecordExplanation = hasPermission(user?.role, 'EXPLANATION_RECORD');
  const canIssueOrder = hasPermission(user?.role, 'ORDER_ISSUE');
  const canDismiss = hasPermission(user?.role, 'CASE_DISMISS');
  const canRecordPayment = hasPermission(user?.role, 'PAYMENT_RECORD');
  const canRequestProsecution = hasPermission(
    user?.role,
    'PROSECUTION_REQUEST',
  );
  const canManageEvidence = hasPermission(user?.role, 'EVIDENCE_MANAGE');

  const getStepState = (stepStatus: CaseStatus) => {
    const order = [
      'DRAFT',
      'NOTICE_ISSUED',
      'EXPLANATION_RECEIVED',
      'ORDER_ISSUED',
      'PAID_CLOSED',
    ];
    const currentMapped =
      fineCase.status === 'INSTALLMENT_ACTIVE' ||
      fineCase.status === 'PENDING_PROSECUTION_APPROVAL'
        ? 'ORDER_ISSUED'
        : fineCase.status === 'RETURNED_FOR_REVISION'
          ? fineCase.revisionPreviousStatus || 'DRAFT'
          : fineCase.status === 'DISMISSED' ||
              fineCase.status === 'REFERRED_PROSECUTOR'
            ? 'PAID_CLOSED'
            : fineCase.status;

    const currentIdx = order.indexOf(currentMapped);
    const stepIdx = order.indexOf(stepStatus);
    if (stepIdx < currentIdx) return 'done';
    if (stepIdx === currentIdx) return 'current';
    return 'upcoming';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <Link
            to="/cases"
            className="mt-1 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-police-900">
                {fineCase.caseNumber}
              </h1>
              <StatusBadge status={fineCase.status} />
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {fineCase.offenseTitle} • ทะเบียน {fineCase.licensePlate}
            </p>
          </div>
        </div>

        {/* Legal Workflow Action Buttons */}
        <div className="flex flex-wrap gap-2">
          {(fineCase.status === 'DRAFT' ||
            fineCase.status === 'RETURNED_FOR_REVISION') &&
            canEditCase && (
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-police-700 bg-white px-4 py-2 text-sm font-semibold text-police-900 hover:bg-sky-50"
              >
                <Pencil className="h-4 w-4" />
                แก้ไขข้อมูลสำนวน
              </button>
            )}

          {fineCase.status === 'RETURNED_FOR_REVISION' && canEditCase && (
            <button
              type="button"
              onClick={() => setActionModal('RESUBMIT_REVISION')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Send className="h-4 w-4" />
              แก้ไขเสร็จแล้ว — ส่งพิจารณาใหม่
            </button>
          )}

          {fineCase.status === 'DRAFT' && canIssueNotice && (
            <button
              type="button"
              onClick={() => setActionModal('NOTICE')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-police-900 px-4 py-2 text-sm font-semibold text-white hover:bg-police-800"
            >
              <Send className="h-4 w-4" />
              ออกหนังสือแจ้งข้อกล่าวหา (พหน.1)
            </button>
          )}

          {fineCase.status === 'NOTICE_ISSUED' && canRecordExplanation && (
            <button
              type="button"
              onClick={() => setActionModal('EXPLANATION')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800"
            >
              <MessageSquareText className="h-4 w-4" />
              บันทึกคำชี้แจง
            </button>
          )}

          {(fineCase.status === 'NOTICE_ISSUED' ||
            fineCase.status === 'EXPLANATION_RECEIVED') &&
            canIssueOrder && (
              <button
                type="button"
                onClick={() => setActionModal('ORDER')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                <FileCheck2 className="h-4 w-4" />
                ออกคำสั่งปรับ (พหน.2-1)
              </button>
            )}

          {fineCase.status === 'EXPLANATION_RECEIVED' && canDismiss && (
            <button
              type="button"
              onClick={() => setActionModal('DISMISS')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-100"
            >
              <XCircle className="h-4 w-4" />
              สั่งยุติเรื่อง
            </button>
          )}

          {(fineCase.status === 'NOTICE_ISSUED' ||
            fineCase.status === 'EXPLANATION_RECEIVED') &&
            canReturnRevision && (
              <button
                type="button"
                onClick={() => setActionModal('RETURN_REVISION')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
              >
                <RotateCcw className="h-4 w-4" />
                ส่งกลับเพื่อแก้ไข
              </button>
            )}

          {(fineCase.status === 'ORDER_ISSUED' ||
            fineCase.status === 'INSTALLMENT_ACTIVE' ||
            fineCase.status === 'PENDING_PROSECUTION_APPROVAL') &&
            canRecordPayment && (
              <button
                type="button"
                onClick={() => setActionModal('PAYMENT')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <CreditCard className="h-4 w-4" />
                บันทึกการชำระค่าปรับ
              </button>
            )}

          {(fineCase.status === 'ORDER_ISSUED' ||
            fineCase.status === 'INSTALLMENT_ACTIVE') &&
            canRequestProsecution && (
              <button
                type="button"
                onClick={() => setActionModal('REQUEST_APPROVAL')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
              >
                <Gavel className="h-4 w-4" />
                เสนอขออนุมัติส่งอัยการ (3 ขั้นตอน)
              </button>
            )}
        </div>
      </div>

      {/* Returned for Revision Alert Banner */}
      {fineCase.status === 'RETURNED_FOR_REVISION' && (
        <section className="rounded-xl border border-rose-300 bg-rose-50 p-5 shadow-xs">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
              <div>
                <h2 className="text-sm font-bold text-rose-900">
                  สำนวนนี้ถูกส่งกลับเพื่อแก้ไข
                </h2>
                {fineCase.revisionReturnedBy && (
                  <p className="mt-0.5 text-xs text-rose-700">
                    สั่งส่งกลับโดย {fineCase.revisionReturnedBy.rank}{' '}
                    {fineCase.revisionReturnedBy.fullName} เมื่อ{' '}
                    {formatThaiDateTime(fineCase.revisionReturnedAt)}
                  </p>
                )}
                {fineCase.revisionReason && (
                  <div className="mt-2 rounded-lg bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 ring-1 ring-rose-200">
                    <strong>สิ่งที่ต้องแก้ไข:</strong> {fineCase.revisionReason}
                  </div>
                )}
              </div>
            </div>

            {canEditCase && (
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  className="rounded-lg border border-police-700 bg-white px-3.5 py-2 text-xs font-semibold text-police-900 hover:bg-sky-50"
                >
                  แก้ไขข้อมูลสำนวน
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('evidences')}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  เพิ่ม/แก้รูปหลักฐาน
                </button>
                <button
                  type="button"
                  onClick={() => setActionModal('RESUBMIT_REVISION')}
                  className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  ส่งพิจารณาใหม่
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Multi-level Prosecution Approval Panel */}
      <ProsecutionApprovalPanel
        fineCase={fineCase}
        currentUserRole={user?.role}
        onOpenReferModal={() => setActionModal('PROSECUTOR')}
      />

      {/* Stepper */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {WORKFLOW_STEPS.map((step) => {
            const state = getStepState(step.status);
            return (
              <div
                key={step.status}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                  state === 'done'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : state === 'current'
                      ? 'border-police-700 bg-police-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="truncate">{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav className="-mb-px flex gap-6 overflow-x-auto text-sm font-medium">
          {(
            [
              { id: 'info', label: 'ข้อมูลสำนวนและข้อกล่าวหา', icon: FileText },
              {
                id: 'evidences',
                label: `รูปภาพประกอบความผิด (${fineCase.evidences.length})`,
                icon: Camera,
              },
              {
                id: 'docs',
                label: `เอกสารทางกฎหมาย (${fineCase.documents.length})`,
                icon: FileCheck2,
              },
              {
                id: 'payments',
                label: `การชำระค่าปรับ (${fineCase.payments.length})`,
                icon: CreditCard,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 border-b-2 pb-3 whitespace-nowrap transition ${
                  active
                    ? 'border-police-900 text-police-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <CaseTabsContent
        activeTab={activeTab}
        fineCase={fineCase}
        paidTotal={paidTotal}
        remainingFine={remainingFine}
        canManageEvidence={canManageEvidence}
        currentUserRole={user?.role}
        onSelectTab={setActiveTab}
        onPreviewDoc={setPreviewDoc}
      />

      {/* Modals */}
      <CaseActionModal
        fineCase={fineCase}
        actionModal={actionModal}
        remainingFine={remainingFine}
        onClose={() => setActionModal(null)}
      />

      <DocumentPreviewModal
        open={previewDoc !== null}
        onClose={() => setPreviewDoc(null)}
        fineCase={fineCase}
        doc={previewDoc}
      />

      <EditCaseModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        fineCase={fineCase}
      />
    </div>
  );
}
