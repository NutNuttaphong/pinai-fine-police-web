import { FormEvent, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  Gavel,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import {
  FineCaseDetail,
  ProsecutionApprovalStep,
  UserRole,
} from '../../shared/types/domain';
import {
  APPROVAL_STEP_STATUS_META,
  ROLE_LABELS,
} from '../../shared/constants/domain';
import { hasPermission } from '../../shared/constants/permissions';
import { Modal } from '../../shared/components/Modal';
import { formatThaiDateTime } from '../../shared/utils/format';

interface ProsecutionApprovalPanelProps {
  fineCase: FineCaseDetail;
  currentUserRole?: UserRole;
  onOpenReferModal: () => void;
}

export function isApprovalChainComplete(
  steps: ProsecutionApprovalStep[],
): boolean {
  if (steps.length === 0) return false;
  const latestRound = Math.max(...steps.map((s) => s.round));
  const latest = steps.filter((s) => s.round === latestRound);
  return (
    latest.length >= 3 &&
    [1, 2, 3].every((order) =>
      latest.some((s) => s.stepOrder === order && s.status === 'APPROVED'),
    )
  );
}

export function ProsecutionApprovalPanel({
  fineCase,
  currentUserRole,
  onOpenReferModal,
}: ProsecutionApprovalPanelProps) {
  const queryClient = useQueryClient();
  const [decisionModal, setDecisionModal] = useState<{
    step: ProsecutionApprovalStep;
    decision: 'APPROVED' | 'REJECTED';
  } | null>(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);

  const decideMutation = useMutation({
    mutationFn: ({
      stepOrder,
      decision,
      commentText,
    }: {
      stepOrder: number;
      decision: 'APPROVED' | 'REJECTED';
      commentText: string;
    }) =>
      apiFetch<FineCaseDetail>(
        `/cases/${fineCase.id}/prosecution-approval/steps/${stepOrder}/decide`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision,
            comment: commentText.trim() || undefined,
          }),
        },
      ),
    onSuccess: (updated) => {
      queryClient.setQueryData(['case-detail', fineCase.id], updated);
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['cases-prosecution-pending'] });
      queryClient.invalidateQueries({
        queryKey: ['cases-prosecution-candidates'],
      });
      queryClient.invalidateQueries({
        queryKey: ['cases-prosecution-installments'],
      });
      setDecisionModal(null);
      setComment('');
      setError(null);
    },
    onError: (err) => {
      setError(
        err instanceof Error ? err.message : 'ไม่สามารถบันทึกผลการอนุมัติได้',
      );
    },
  });

  if (fineCase.approvalSteps.length === 0) {
    return null;
  }

  const latestRound = Math.max(...fineCase.approvalSteps.map((s) => s.round));
  const latestSteps = fineCase.approvalSteps
    .filter((s) => s.round === latestRound)
    .sort((a, b) => a.stepOrder - b.stepOrder);
  const previousSteps = fineCase.approvalSteps.filter(
    (s) => s.round < latestRound,
  );

  const fullyApproved = isApprovalChainComplete(fineCase.approvalSteps);
  const canReferNow =
    fineCase.status === 'PENDING_PROSECUTION_APPROVAL' &&
    fullyApproved &&
    hasPermission(currentUserRole, 'PROSECUTION_REFER');

  const handleSubmitDecision = (e: FormEvent) => {
    e.preventDefault();
    if (!decisionModal) return;
    if (decisionModal.decision === 'REJECTED' && !comment.trim()) {
      setError('กรุณาระบุเหตุผลการตีกลับแก้ไขสำนวน');
      return;
    }
    decideMutation.mutate({
      stepOrder: decisionModal.step.stepOrder,
      decision: decisionModal.decision,
      commentText: comment,
    });
  };

  return (
    <section className="rounded-xl border border-indigo-200 bg-white p-5 shadow-xs">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-police-900">
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
            ลำดับขั้นการอนุมัติก่อนนำส่งสำนวนพนักงานอัยการ (รอบที่ {latestRound})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            ต้องผ่านการตรวจสอบและลงนามอนุมัติครบทั้ง 3 ลำดับขั้นตามสายบังคับบัญชา จึงจะสามารถนำส่งสำนวนอัยการ (ม.23) ได้
          </p>
        </div>

        {fineCase.status === 'PENDING_PROSECUTION_APPROVAL' && (
          <div>
            {fullyApproved ? (
              canReferNow ? (
                <button
                  type="button"
                  onClick={onOpenReferModal}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-800"
                >
                  <Gavel className="h-4 w-4 shrink-0" />
                  อนุมัติครบแล้ว — นำส่งสำนวนอัยการ (ม.23)
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  ผ่านการอนุมัติครบ 3 ขั้น (รอ ผกก.สถานี นำส่งอัยการ)
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                <Lock className="h-3.5 w-3.5" />
                ยังไม่สามารถส่งอัยการได้ (รอการอนุมัติตามลำดับ)
              </span>
            )}
          </div>
        )}
      </div>

      {/* 3-tier Step Cards */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {latestSteps.map((step) => {
          const meta = APPROVAL_STEP_STATUS_META[step.status];
          const canActOnStep =
            fineCase.status === 'PENDING_PROSECUTION_APPROVAL' &&
            step.status === 'PENDING' &&
            ((step.stepOrder === 2 &&
              hasPermission(currentUserRole, 'PROSECUTION_APPROVE_STEP_2')) ||
              (step.stepOrder === 3 &&
                hasPermission(currentUserRole, 'PROSECUTION_APPROVE_STEP_3')));

          return (
            <div
              key={step.id}
              className={`flex flex-col justify-between rounded-xl border p-4 ${
                step.status === 'APPROVED'
                  ? 'border-emerald-200 bg-emerald-50/40'
                  : step.status === 'PENDING'
                    ? 'border-amber-300 bg-amber-50/50 ring-1 ring-amber-200'
                    : step.status === 'REJECTED'
                      ? 'border-rose-200 bg-rose-50/50'
                      : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-police-900">
                    {step.stepTitle}
                  </span>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                </div>

                <div className="mt-2 text-xs text-slate-600">
                  ผู้มีอำนาจพิจารณา:{' '}
                  <strong className="text-slate-800">
                    {ROLE_LABELS[step.requiredRole]}
                  </strong>
                </div>

                {step.decidedBy && (
                  <div className="mt-2 text-xs text-slate-700">
                    ดำเนินการโดย: {step.decidedBy.rank} {step.decidedBy.fullName}
                    <div className="text-[11px] text-slate-500">
                      {formatThaiDateTime(step.decidedAt)}
                    </div>
                  </div>
                )}

                {step.comment && (
                  <div className="mt-2 rounded-lg bg-white/80 p-2.5 text-xs text-slate-700 ring-1 ring-slate-200/70">
                    &ldquo;{step.comment}&rdquo;
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2">
                {canActOnStep && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setComment('');
                        setDecisionModal({ step, decision: 'APPROVED' });
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      อนุมัติขั้นนี้
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setComment('');
                        setDecisionModal({ step, decision: 'REJECTED' });
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      ตีกลับ
                    </button>
                  </div>
                )}

                {fineCase.status === 'PENDING_PROSECUTION_APPROVAL' &&
                  step.status === 'PENDING' &&
                  !canActOnStep && (
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-800">
                      <Clock className="h-3.5 w-3.5" />
                      รอ {ROLE_LABELS[step.requiredRole]} พิจารณา
                    </div>
                  )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Previous rejected rounds */}
      {previousSteps.length > 0 && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <div className="font-semibold text-slate-700">
            ประวัติรอบการพิจารณาที่ถูกตีกลับก่อนหน้า (
            {latestRound - 1} รอบ)
          </div>
          <ul className="mt-1.5 space-y-1">
            {previousSteps
              .filter((s) => s.status === 'REJECTED')
              .map((s) => (
                <li key={s.id}>
                  • รอบที่ {s.round} ({s.stepTitle}) — ตีกลับโดย{' '}
                  {s.decidedBy?.rank} {s.decidedBy?.fullName}: &ldquo;
                  {s.comment}&rdquo; ({formatThaiDateTime(s.decidedAt)})
                </li>
              ))}
          </ul>
        </div>
      )}

      {/* Decision Modal */}
      <Modal
        open={decisionModal !== null}
        onClose={() => {
          setDecisionModal(null);
          setError(null);
        }}
        title={
          decisionModal?.decision === 'APPROVED'
            ? `ยืนยันการอนุมัติ: ${decisionModal.step.stepTitle}`
            : `ตีกลับแก้ไขสำนวน: ${decisionModal?.step.stepTitle ?? ''}`
        }
      >
        <form onSubmit={handleSubmitDecision} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">
              {decisionModal?.decision === 'APPROVED'
                ? 'ความเห็นประกอบการอนุมัติ (ถ้ามี)'
                : 'ระบุเหตุผลการตีกลับและสิ่งที่ต้องแก้ไข *'}
            </label>
            <textarea
              rows={3}
              required={decisionModal?.decision === 'REJECTED'}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                decisionModal?.decision === 'APPROVED'
                  ? 'เช่น ตรวจเอกสาร พหน.1, พหน.2-1 และรูปถ่ายประกอบครบถ้วน เห็นควรอนุมัติ'
                  : 'เช่น กรุณาแนบภาพถ่ายหลักฐานเพิ่มเติมหรือตรวจความถูกต้องของเลขใบสั่ง'
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDecisionModal(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={decideMutation.isPending}
              className={`rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 ${
                decisionModal?.decision === 'APPROVED'
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-rose-700 hover:bg-rose-800'
              }`}
            >
              {decideMutation.isPending
                ? 'กำลังบันทึก...'
                : decisionModal?.decision === 'APPROVED'
                  ? 'ยืนยันอนุมัติ'
                  : 'ยืนยันตีกลับแก้ไข'}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
