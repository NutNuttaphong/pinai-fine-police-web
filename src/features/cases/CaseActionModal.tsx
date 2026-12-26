import { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../shared/api/http';
import { FineCaseDetail } from '../../shared/types/domain';
import { Modal } from '../../shared/components/Modal';
import { formatCurrency } from '../../shared/utils/format';

export type CaseActionModalType =
  | null
  | 'NOTICE'
  | 'EXPLANATION'
  | 'ORDER'
  | 'DISMISS'
  | 'RETURN_REVISION'
  | 'RESUBMIT_REVISION'
  | 'PAYMENT'
  | 'REQUEST_APPROVAL'
  | 'PROSECUTOR';

interface CaseActionModalProps {
  fineCase: FineCaseDetail;
  actionModal: CaseActionModalType;
  remainingFine: number;
  onClose: () => void;
}

const MODAL_TITLES: Record<Exclude<CaseActionModalType, null>, string> = {
  NOTICE: 'ออกหนังสือแจ้งข้อกล่าวหา (พหน.1)',
  EXPLANATION: 'บันทึกคำชี้แจงของผู้ถูกกล่าวหา',
  ORDER: 'อนุมัติและออกคำสั่งปรับเป็นพินัย (พหน.2-1)',
  DISMISS: 'สั่งยุติเรื่อง',
  RETURN_REVISION: 'ส่งกลับสำนวนให้พนักงานเจ้าหน้าที่แก้ไข',
  RESUBMIT_REVISION: 'ยืนยันส่งสำนวนกลับเพื่อพิจารณาใหม่',
  PAYMENT: 'บันทึกการชำระค่าปรับเป็นพินัย',
  REQUEST_APPROVAL: 'เสนอขออนุมัติส่งสำนวนพนักงานอัยการ (ลำดับที่ 1/3)',
  PROSECUTOR: 'สรุปสำนวนส่งพนักงานอัยการ (มาตรา 23)',
};

export function CaseActionModal({
  fineCase,
  actionModal,
  remainingFine,
  onClose,
}: CaseActionModalProps) {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  const [explanationDays, setExplanationDays] = useState(30);
  const [explanationText, setExplanationText] = useState('');
  const [adjustedFine, setAdjustedFine] = useState('');
  const [dismissReason, setDismissReason] = useState('');
  const [revisionReasonInput, setRevisionReasonInput] = useState('');
  const [resubmitNote, setResubmitNote] = useState('');
  const [payType, setPayType] = useState<'FULL' | 'INSTALLMENT'>('FULL');
  const [payAmount, setPayAmount] = useState('');
  const [payInstallmentNo, setPayInstallmentNo] = useState(1);
  const [payTotalInstallments, setPayTotalInstallments] = useState(1);
  const [payRef, setPayRef] = useState('');
  const [payNote, setPayNote] = useState('');
  const [approvalRequestNotes, setApprovalRequestNotes] = useState('');
  const [prosecutorRef, setProsecutorRef] = useState('');
  const [prosecutorNotes, setProsecutorNotes] = useState('');

  useEffect(() => {
    if (!actionModal) return;
    setActionError(null);
    if (actionModal === 'ORDER') {
      setAdjustedFine(String(fineCase.fineAmount));
    } else if (actionModal === 'PAYMENT') {
      const schedules = fineCase.installments ?? [];
      const nextUnpaid = schedules.find((s) => s.status !== 'PAID');
      const preferInstallment =
        fineCase.status === 'INSTALLMENT_ACTIVE' && schedules.length > 0;
      setPayType(preferInstallment ? 'INSTALLMENT' : 'FULL');
      setPayInstallmentNo(nextUnpaid?.installmentNo ?? 1);
      setPayTotalInstallments(
        schedules.length > 0
          ? schedules.length
          : (fineCase.installmentRequestMonths ?? 1),
      );
      setPayAmount(
        String(
          preferInstallment && nextUnpaid
            ? Math.min(nextUnpaid.amount, remainingFine)
            : remainingFine,
        ),
      );
      setPayRef(`RCP-${Date.now().toString().slice(-6)}`);
      setPayNote('');
    } else if (actionModal === 'RETURN_REVISION') {
      setRevisionReasonInput('');
    } else if (actionModal === 'RESUBMIT_REVISION') {
      setResubmitNote('');
    } else if (actionModal === 'REQUEST_APPROVAL') {
      setApprovalRequestNotes(
        'ผู้ถูกกล่าวหาไม่ชำระค่าปรับภายในกำหนด เอกสาร พหน.1, พหน.2-1 และพยานหลักฐานครบถ้วน ขอเสนอพิจารณาอนุมัติตามลำดับขั้นเพื่อส่งอัยการ ม.23',
      );
    } else if (actionModal === 'PROSECUTOR') {
      setProsecutorRef(
        `อส.${new Date().getFullYear() + 543}-${Date.now().toString().slice(-4)}`,
      );
      setProsecutorNotes('');
    }
  }, [
    actionModal,
    fineCase.fineAmount,
    fineCase.installments,
    fineCase.installmentRequestMonths,
    fineCase.status,
    remainingFine,
  ]);

  const actionMutation = useMutation({
    mutationFn: ({ path, body }: { path: string; body: unknown }) =>
      apiFetch<FineCaseDetail>(`/cases/${fineCase.id}/${path}`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['case-detail', fineCase.id], updated);
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['cases-prosecution-pending'] });
      queryClient.invalidateQueries({
        queryKey: ['cases-prosecution-candidates'],
      });
      queryClient.invalidateQueries({ queryKey: ['cases-prosecution-referred'] });
      onClose();
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'ดำเนินการไม่สำเร็จ');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);

    if (actionModal === 'NOTICE') {
      actionMutation.mutate({
        path: 'issue-notice',
        body: { explanationDays: Number(explanationDays) },
      });
    } else if (actionModal === 'EXPLANATION') {
      actionMutation.mutate({
        path: 'explanation',
        body: { explanationText },
      });
    } else if (actionModal === 'ORDER') {
      actionMutation.mutate({
        path: 'issue-order',
        body: {
          adjustedFineAmount: adjustedFine
            ? Number(adjustedFine)
            : fineCase.fineAmount,
          paymentDays: 30,
        },
      });
    } else if (actionModal === 'DISMISS') {
      actionMutation.mutate({
        path: 'dismiss',
        body: { reason: dismissReason },
      });
    } else if (actionModal === 'RETURN_REVISION') {
      actionMutation.mutate({
        path: 'return-for-revision',
        body: { reason: revisionReasonInput },
      });
    } else if (actionModal === 'RESUBMIT_REVISION') {
      actionMutation.mutate({
        path: 'resubmit',
        body: { revisionNote: resubmitNote || undefined },
      });
    } else if (actionModal === 'PAYMENT') {
      actionMutation.mutate({
        path: 'payments',
        body: {
          paymentType: payType,
          installmentNo: payType === 'INSTALLMENT' ? Number(payInstallmentNo) : 1,
          totalInstallments:
            payType === 'INSTALLMENT' ? Number(payTotalInstallments) : 1,
          amount: Number(payAmount),
          referenceNo: payRef,
          note: payNote || undefined,
        },
      });
    } else if (actionModal === 'REQUEST_APPROVAL') {
      actionMutation.mutate({
        path: 'prosecution-approval/request',
        body: { notes: approvalRequestNotes },
      });
    } else if (actionModal === 'PROSECUTOR') {
      actionMutation.mutate({
        path: 'refer-prosecutor',
        body: {
          prosecutorRefNo: prosecutorRef,
          prosecutorNotes,
        },
      });
    }
  };

  return (
    <Modal
      open={actionModal !== null}
      onClose={onClose}
      title={actionModal ? MODAL_TITLES[actionModal] : ''}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {actionError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {actionError}
          </div>
        )}

        {actionModal === 'NOTICE' && (
          <div>
            <label className="block text-xs font-medium text-slate-700">
              กำหนดระยะเวลาให้ผู้ถูกกล่าวหาชี้แจง (วัน) — กฎหมายกำหนดไม่น้อยกว่า 30 วัน
            </label>
            <input
              type="number"
              min={30}
              max={90}
              required
              value={explanationDays}
              onChange={(e) => setExplanationDays(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        )}

        {actionModal === 'EXPLANATION' && (
          <div>
            <label className="block text-xs font-medium text-slate-700">
              สรุปคำชี้แจงและพยานหลักฐานจากผู้ถูกกล่าวหา *
            </label>
            <textarea
              rows={4}
              required
              value={explanationText}
              onChange={(e) => setExplanationText(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        )}

        {actionModal === 'ORDER' && (
          <div>
            <label className="block text-xs font-medium text-slate-700">
              จำนวนเงินค่าปรับเป็นพินัยตามคำสั่ง พหน.2-1 (บาท) *
            </label>
            <input
              type="number"
              min={100}
              max={100000}
              required
              value={adjustedFine}
              onChange={(e) => setAdjustedFine(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        )}

        {actionModal === 'DISMISS' && (
          <div>
            <label className="block text-xs font-medium text-slate-700">
              เหตุผลการสั่งยุติเรื่อง *
            </label>
            <textarea
              rows={3}
              required
              value={dismissReason}
              onChange={(e) => setDismissReason(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        )}

        {actionModal === 'RETURN_REVISION' && (
          <div>
            <label className="block text-xs font-medium text-slate-700">
              ระบุรายละเอียดหรือข้อบกพร่องที่ต้องการให้พนักงานเจ้าหน้าที่แก้ไข *
            </label>
            <textarea
              rows={4}
              required
              value={revisionReasonInput}
              onChange={(e) => setRevisionReasonInput(e.target.value)}
              placeholder="เช่น เลขทะเบียนรถไม่ตรงกับภาพหลักฐาน หรือกรุณาแนบภาพถ่ายเพิ่มเติม"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        )}

        {actionModal === 'RESUBMIT_REVISION' && (
          <div className="space-y-2">
            <p className="text-xs text-slate-600">
              เมื่อยืนยัน ระบบจะเปลี่ยนสถานะสำนวนกลับไปยังขั้นตอนก่อนถูกส่งกลับ เพื่อให้ผู้บังคับบัญชาพิจารณาต่อ
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                บันทึกสรุปสิ่งที่แก้ไขเรียบร้อยแล้ว (ถ้ามี)
              </label>
              <textarea
                rows={3}
                value={resubmitNote}
                onChange={(e) => setResubmitNote(e.target.value)}
                placeholder="เช่น แก้ไขสถานที่เกิดเหตุและแนบภาพถ่ายประกอบเพิ่มเติมเรียบร้อยแล้ว"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {actionModal === 'PAYMENT' && (
          <div className="space-y-3">
            {fineCase.status === 'PENDING_PROSECUTION_APPROVAL' && (
              <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                สำนวนอยู่ระหว่างรออนุมัติส่งอัยการ — หากชำระเต็มจำนวนคงค้าง (
                <strong>{formatCurrency(remainingFine)}</strong>) ระบบจะยุติการส่งอัยการและปิดคดีทันที
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700">
                รูปแบบการชำระ
              </label>
              <select
                value={payType}
                disabled={fineCase.status === 'PENDING_PROSECUTION_APPROVAL'}
                onChange={(e) => {
                  const next = e.target.value as 'FULL' | 'INSTALLMENT';
                  setPayType(next);
                  if (next === 'FULL') {
                    setPayAmount(String(remainingFine));
                  } else {
                    const schedules = fineCase.installments ?? [];
                    const nextUnpaid = schedules.find((s) => s.status !== 'PAID');
                    setPayInstallmentNo(nextUnpaid?.installmentNo ?? 1);
                    setPayTotalInstallments(
                      schedules.length > 0
                        ? schedules.length
                        : Math.max(2, fineCase.installmentRequestMonths ?? 2),
                    );
                    if (nextUnpaid) {
                      setPayAmount(
                        String(Math.min(nextUnpaid.amount, remainingFine)),
                      );
                    }
                  }
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
              >
                <option value="FULL">ชำระเต็มจำนวน</option>
                <option value="INSTALLMENT">ผ่อนชำระบางส่วน</option>
              </select>
            </div>
            {payType === 'INSTALLMENT' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    งวดที่ *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={payInstallmentNo}
                    onChange={(e) =>
                      setPayInstallmentNo(Number(e.target.value))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    จำนวนงวดทั้งหมด *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={payTotalInstallments}
                    onChange={(e) =>
                      setPayTotalInstallments(Number(e.target.value))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700">
                จำนวนเงินที่รับชำระ (คงค้าง {formatCurrency(remainingFine)}) *
              </label>
              <input
                type="number"
                step="0.01"
                min={
                  fineCase.status === 'PENDING_PROSECUTION_APPROVAL'
                    ? remainingFine
                    : 0.01
                }
                max={remainingFine}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                เลขที่ใบเสร็จ / เลขอ้างอิงการโอน *
              </label>
              <input
                type="text"
                required
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                หมายเหตุ
              </label>
              <input
                type="text"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {actionModal === 'REQUEST_APPROVAL' && (
          <div className="space-y-3">
            <div className="rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-900">
              เมื่อยื่นคำขอแล้ว สำนวนจะต้องผ่านการอนุมัติตามลำดับ:
              <strong>
                {' '}
                (1) พนักงานเจ้าหน้าที่ → (2) หัวหน้างานจราจร → (3) ผู้กำกับการสถานีตำรวจ
              </strong>{' '}
              ครบทั้ง 3 ลำดับขั้นจึงจะสามารถนำส่งอัยการได้
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                บันทึกสรุปความครบถ้วนของสำนวนและเหตุผลขอส่งอัยการ *
              </label>
              <textarea
                rows={4}
                required
                value={approvalRequestNotes}
                onChange={(e) => setApprovalRequestNotes(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {actionModal === 'PROSECUTOR' && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                เลขที่หนังสือนำส่งพนักงานอัยการ *
              </label>
              <input
                type="text"
                required
                value={prosecutorRef}
                onChange={(e) => setProsecutorRef(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                สรุปข้อเท็จจริงและเหตุผลส่งฟ้องศาลตามมาตรา 23 *
              </label>
              <textarea
                rows={4}
                required
                value={prosecutorNotes}
                onChange={(e) => setProsecutorNotes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={actionMutation.isPending}
            className="rounded-lg bg-police-900 px-4 py-2 text-xs font-semibold text-white hover:bg-police-800 disabled:opacity-60"
          >
            {actionMutation.isPending ? 'กำลังบันทึก...' : 'ยืนยันดำเนินการ'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
