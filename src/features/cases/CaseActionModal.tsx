import { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../shared/api/http';
import { CaseDocument, FineCaseDetail } from '../../shared/types/domain';
import { Modal } from '../../shared/components/Modal';
import { useToast } from '../../shared/components/ToastContext';
import { formatCurrency } from '../../shared/utils/format';

export type CaseActionModalType =
  | null
  | 'NOTICE'
  | 'EXPLANATION'
  | 'ORDER'
  | 'DISMISS'
  | 'CANCEL'
  | 'RECORD_DELIVERY'
  | 'RETURN_REVISION'
  | 'RESUBMIT_REVISION'
  | 'PAYMENT'
  | 'REQUEST_APPROVAL'
  | 'PROSECUTOR';

interface CaseActionModalProps {
  fineCase: FineCaseDetail;
  actionModal: CaseActionModalType;
  remainingFine: number;
  isPaymentOverdue?: boolean;
  onClose: () => void;
  onPreviewDoc?: (doc: CaseDocument) => void;
}

const MODAL_TITLES: Record<Exclude<CaseActionModalType, null>, string> = {
  NOTICE: 'ออกหนังสือแจ้งข้อกล่าวหา (พหน.1)',
  EXPLANATION: 'บันทึกคำชี้แจงของผู้ถูกกล่าวหา',
  ORDER: 'อนุมัติและออกคำสั่งปรับเป็นพินัย (พหน.2-1)',
  DISMISS: 'สั่งยุติเรื่อง / เพิกถอนคำสั่งปรับ',
  CANCEL: 'ยกเลิกสำนวนร่าง (ก่อนออก พหน.1)',
  RECORD_DELIVERY: 'บันทึกวันที่ได้รับเอกสารตามใบตอบรับไปรษณีย์ (ป.133 ก.)',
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
  isPaymentOverdue = true,
  onClose,
  onPreviewDoc,
}: CaseActionModalProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [actionError, setActionError] = useState<string | null>(null);

  const [explanationDays, setExplanationDays] = useState(30);
  const [explanationText, setExplanationText] = useState('');
  const [adjustedFine, setAdjustedFine] = useState('');
  const [paymentDays, setPaymentDays] = useState(30);
  const [dismissReason, setDismissReason] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [revisionReasonInput, setRevisionReasonInput] = useState('');
  const [resubmitNote, setResubmitNote] = useState('');
  const [payType, setPayType] = useState<'FULL' | 'INSTALLMENT'>('FULL');
  const [payAmount, setPayAmount] = useState('');
  const [payInstallmentNo, setPayInstallmentNo] = useState(1);
  const [payTotalInstallments, setPayTotalInstallments] = useState(1);
  const [payRef, setPayRef] = useState('');
  const [payNote, setPayNote] = useState('');
  const [approvalRequestNotes, setApprovalRequestNotes] = useState('');
  const [referralTrigger, setReferralTrigger] = useState<'OVERDUE' | 'OBJECTED'>(
    'OVERDUE',
  );
  const [deliveryDate, setDeliveryDate] = useState('');
  const [postalTrackingNo, setPostalTrackingNo] = useState('');
  const [prosecutorRef, setProsecutorRef] = useState('');
  const [prosecutorNotes, setProsecutorNotes] = useState('');

  useEffect(() => {
    if (!actionModal) return;
    setActionError(null);
    if (actionModal === 'ORDER') {
      setAdjustedFine(String(fineCase.fineAmount));
      setPaymentDays(30);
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
      setPayRef('');
      setPayNote('');
    } else if (actionModal === 'RETURN_REVISION') {
      setRevisionReasonInput('');
    } else if (actionModal === 'CANCEL') {
      setCancelReason('');
    } else if (actionModal === 'RECORD_DELIVERY') {
      setDeliveryDate(new Date().toISOString().slice(0, 10));
      setPostalTrackingNo(fineCase.postalTrackingNo || '');
    } else if (actionModal === 'EXPLANATION') {
      setExplanationText('');
    } else if (actionModal === 'RESUBMIT_REVISION') {
      setResubmitNote('');
    } else if (actionModal === 'REQUEST_APPROVAL') {
      const defaultTrigger = isPaymentOverdue ? 'OVERDUE' : 'OBJECTED';
      setReferralTrigger(defaultTrigger);
      setApprovalRequestNotes(
        defaultTrigger === 'OVERDUE'
          ? 'ผู้ถูกกล่าวหาไม่ชำระค่าปรับภายในกำหนด เอกสาร พหน.1, พหน.2-1 และพยานหลักฐานครบถ้วน ขอเสนอพิจารณาอนุมัติตามลำดับขั้นเพื่อส่งอัยการ ม.23'
          : 'ผู้ถูกกล่าวหาปฏิเสธ/ไม่เห็นด้วยกับคำสั่งปรับเป็นพินัย พหน.2-1 และประสงค์ขอสู้คดีในชั้นศาล ขอเสนอพิจารณาอนุมัติตามลำดับขั้นเพื่อส่งอัยการ ม.23',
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
    fineCase.postalTrackingNo,
    fineCase.status,
    isPaymentOverdue,
    remainingFine,
  ]);

  const actionMutation = useMutation({
    mutationFn: ({ path, body }: { path: string; body: unknown }) =>
      apiFetch<FineCaseDetail>(`/cases/${fineCase.id}/${path}`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: (updated, variables) => {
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
      queryClient.invalidateQueries({ queryKey: ['cases-prosecution-referred'] });

      const modalKey = actionModal;
      const docForToast =
        variables.path === 'issue-notice'
          ? updated.documents.find((d) => d.docType === 'PHN_1')
          : variables.path === 'issue-order'
            ? updated.documents.find((d) => d.docType === 'PHN_2_1')
            : variables.path === 'refer-prosecutor'
              ? updated.documents.find((d) => d.docType === 'PROSECUTION_SUMMARY')
              : undefined;

      showToast({
        type: 'success',
        title: modalKey ? `${MODAL_TITLES[modalKey]} สำเร็จ` : 'ดำเนินการสำเร็จ',
        description: `สำนวน ${updated.caseNumber} อัปเดตสถานะเรียบร้อยแล้ว`,
        action:
          docForToast && onPreviewDoc
            ? {
                label: 'เปิดพิมพ์เอกสารทันที',
                onClick: () => onPreviewDoc(docForToast),
              }
            : undefined,
      });
      onClose();
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'ดำเนินการไม่สำเร็จ');
    },
  });

  const hasApprovedInstallmentPlan =
    fineCase.status === 'INSTALLMENT_ACTIVE' ||
    fineCase.installmentRequestStatus === 'APPROVED' ||
    (fineCase.installments?.length ?? 0) > 0;
  const allowInstallmentPayment =
    hasApprovedInstallmentPlan &&
    fineCase.status !== 'PENDING_PROSECUTION_APPROVAL';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);

    if (actionModal === 'NOTICE') {
      actionMutation.mutate({
        path: 'issue-notice',
        body: { explanationDays: Number(explanationDays) },
      });
    } else if (actionModal === 'EXPLANATION') {
      const trimmed = explanationText.trim();
      if (!trimmed) {
        setActionError('กรุณาระบุข้อความคำชี้แจง');
        return;
      }
      actionMutation.mutate({
        path: 'explanation',
        body: { explanationText: trimmed },
      });
    } else if (actionModal === 'ORDER') {
      actionMutation.mutate({
        path: 'issue-order',
        body: {
          adjustedFineAmount: adjustedFine
            ? Number(adjustedFine)
            : fineCase.fineAmount,
          paymentDays: Number(paymentDays) || 30,
        },
      });
    } else if (actionModal === 'DISMISS') {
      const trimmed = dismissReason.trim();
      if (!trimmed) {
        setActionError('กรุณาระบุเหตุผลการสั่งยุติเรื่อง');
        return;
      }
      actionMutation.mutate({
        path: 'dismiss',
        body: { reason: trimmed },
      });
    } else if (actionModal === 'CANCEL') {
      const trimmed = cancelReason.trim();
      if (!trimmed) {
        setActionError('กรุณาระบุเหตุผลการยกเลิกสำนวนร่าง');
        return;
      }
      actionMutation.mutate({
        path: 'cancel',
        body: { reason: trimmed },
      });
    } else if (actionModal === 'RECORD_DELIVERY') {
      if (!deliveryDate) {
        setActionError('กรุณาระบุวันที่ผู้ถูกกล่าวหาได้รับเอกสาร');
        return;
      }
      const docType = fineCase.status === 'NOTICE_ISSUED' ? 'PHN_1' : 'PHN_2_1';
      actionMutation.mutate({
        path: 'record-delivery',
        body: {
          docType,
          deliveredAt: new Date(`${deliveryDate}T09:00:00+07:00`).toISOString(),
          postalTrackingNo: postalTrackingNo.trim() || undefined,
        },
      });
    } else if (actionModal === 'RETURN_REVISION') {
      const trimmed = revisionReasonInput.trim();
      if (!trimmed) {
        setActionError('กรุณาระบุเหตุผลการส่งกลับแก้ไข');
        return;
      }
      actionMutation.mutate({
        path: 'return-for-revision',
        body: { reason: trimmed },
      });
    } else if (actionModal === 'RESUBMIT_REVISION') {
      actionMutation.mutate({
        path: 'resubmit',
        body: { revisionNote: resubmitNote.trim() || undefined },
      });
    } else if (actionModal === 'PAYMENT') {
      const trimmedRef = payRef.trim();
      if (!trimmedRef) {
        setActionError('กรุณาระบุเลขที่ใบเสร็จ / เลขอ้างอิงการโอน');
        return;
      }
      const effectivePayType = allowInstallmentPayment ? payType : 'FULL';
      const numericAmount =
        effectivePayType === 'FULL' ? remainingFine : Number(payAmount);
      if (
        effectivePayType === 'INSTALLMENT' &&
        Number(payInstallmentNo) > Number(payTotalInstallments)
      ) {
        setActionError('ลำดับงวดที่ชำระต้องไม่เกินจำนวนงวดทั้งหมด');
        return;
      }
      actionMutation.mutate({
        path: 'payments',
        body: {
          paymentType: effectivePayType,
          installmentNo:
            effectivePayType === 'INSTALLMENT' ? Number(payInstallmentNo) : 1,
          totalInstallments:
            effectivePayType === 'INSTALLMENT'
              ? Number(payTotalInstallments)
              : 1,
          amount: numericAmount,
          referenceNo: trimmedRef,
          note: payNote.trim() || undefined,
        },
      });
    } else if (actionModal === 'REQUEST_APPROVAL') {
      const trimmed = approvalRequestNotes.trim();
      if (!trimmed) {
        setActionError('กรุณาระบุเหตุผลและบันทึกสรุปขอเสนอส่งอัยการ');
        return;
      }
      actionMutation.mutate({
        path: 'prosecution-approval/request',
        body: {
          notes: trimmed,
          referralTrigger,
        },
      });
    } else if (actionModal === 'PROSECUTOR') {
      const trimmedRef = prosecutorRef.trim();
      const trimmedNotes = prosecutorNotes.trim();
      if (!trimmedRef || !trimmedNotes) {
        setActionError('กรุณาระบุเลขที่หนังสือนำส่งและเหตุผลส่งฟ้องอัยการ');
        return;
      }
      actionMutation.mutate({
        path: 'refer-prosecutor',
        body: {
          prosecutorRefNo: trimmedRef,
          prosecutorNotes: trimmedNotes,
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
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-violet-200 bg-violet-50/70 px-3 py-2 text-xs text-violet-950">
              <span>กรณีผู้ถูกกล่าวหามาพบที่สถานีและรับสารภาพ/สละสิทธิชี้แจง 30 วัน:</span>
              <button
                type="button"
                onClick={() =>
                  setExplanationText(
                    'ผู้ถูกกล่าวหามาพบพนักงานเจ้าหน้าที่ด้วยตนเอง ให้การรับสารภาพตลอดข้อกล่าวหา และขอสละสิทธิระยะเวลาชี้แจง 30 วัน เพื่อประสงค์ให้พิจารณาออกคำสั่งปรับเป็นพินัย (พหน.2-1) ทันที',
                  )
                }
                className="rounded-md bg-violet-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-800"
              >
                เติมข้อความรับสารภาพ / สละสิทธิ 30 วัน
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                สรุปคำชี้แจง / คำรับสารภาพและพยานหลักฐานจากผู้ถูกกล่าวหา *
              </label>
              <textarea
                rows={4}
                required
                value={explanationText}
                onChange={(e) => setExplanationText(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {actionModal === 'ORDER' && (
          <div className="space-y-3">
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
            <div>
              <label className="block text-xs font-medium text-slate-700">
                กำหนดระยะเวลาชำระค่าปรับ (วัน) — 15 ถึง 90 วัน *
              </label>
              <input
                type="number"
                min={15}
                max={90}
                required
                value={paymentDays}
                onChange={(e) => setPaymentDays(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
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

        {actionModal === 'CANCEL' && (
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              การยกเลิกสำนวนร่างจะเปลี่ยนสถานะเป็น <strong>ยกเลิกแล้ว</strong> โดยไม่ลบประวัติออกจากระบบ Audit Log และจะปลดล็อกเลขใบสั่ง PTM เพื่อให้สามารถบันทึกใหม่ได้อย่างถูกต้อง
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                เหตุผลการยกเลิกสำนวนร่าง *
              </label>
              <textarea
                rows={3}
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="เช่น บันทึกข้อมูลร่างสำนวนซ้ำซ้อน หรือเลือกฐานความผิด/สถานีผิดพลาดก่อนออก พหน.1"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {actionModal === 'RECORD_DELIVERY' && (
          <div className="space-y-3">
            <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-police-900">
              บันทึกวันที่ผู้ถูกกล่าวหาเซ็นรับเอกสารตามใบตอบรับไปรษณีย์ (ป.133 ก.) — ระบบจะคำนวณวันครบกำหนด 30 วันใหม่นับจากวันที่รับเอกสารโดยอัตโนมัติ (
              <strong>
                {fineCase.status === 'NOTICE_ISSUED'
                  ? 'หนังสือแจ้งข้อกล่าวหา พหน.1'
                  : 'คำสั่งปรับเป็นพินัย พหน.2-1'}
              </strong>
              )
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                วันที่ผู้ถูกกล่าวหาได้รับเอกสาร *
              </label>
              <input
                type="date"
                required
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                เลขที่ไปรษณีย์ลงทะเบียนตอบรับ (ถ้ามี)
              </label>
              <input
                type="text"
                value={postalTrackingNo}
                onChange={(e) => setPostalTrackingNo(e.target.value)}
                placeholder="เช่น RF123456789TH"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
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
              {fineCase.revisionPreviousStatus === 'ORDER_ISSUED' ||
              fineCase.revisionPreviousStatus === 'INSTALLMENT_ACTIVE'
                ? 'เมื่อยืนยัน ระบบจะคืนสถานะสำนวนกลับเป็น "ออกคำสั่งปรับแล้ว (พหน.2-1)" จากนั้นท่านสามารถกดปุ่ม "เสนอขออนุมัติส่งอัยการ (3 ขั้นตอน)" เพื่อเริ่มรอบอนุมัติส่งอัยการรอบใหม่ได้ทันที'
                : 'เมื่อยืนยัน ระบบจะเปลี่ยนสถานะสำนวนกลับไปยังขั้นตอนก่อนถูกส่งกลับ เพื่อให้ผู้บังคับบัญชาพิจารณาต่อ'}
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
                value={allowInstallmentPayment ? payType : 'FULL'}
                disabled={!allowInstallmentPayment}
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
                {allowInstallmentPayment && (
                  <option value="INSTALLMENT">ผ่อนชำระตามแผนที่อนุมัติ</option>
                )}
              </select>
              {!allowInstallmentPayment &&
                fineCase.status !== 'PENDING_PROSECUTION_APPROVAL' && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    รับชำระเต็มจำนวนคงค้างเท่านั้น (หากต้องการผ่อนชำระต้องได้รับอนุมัติแผนจากหัวหน้างานจราจรก่อน)
                  </p>
                )}
            </div>
            {allowInstallmentPayment && payType === 'INSTALLMENT' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    งวดที่ *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={payTotalInstallments}
                    readOnly={(fineCase.installments?.length ?? 0) > 0}
                    required
                    value={payInstallmentNo}
                    onChange={(e) =>
                      setPayInstallmentNo(Number(e.target.value))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm read-only:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    จำนวนงวดทั้งหมด *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    readOnly={(fineCase.installments?.length ?? 0) > 0}
                    required
                    value={payTotalInstallments}
                    onChange={(e) =>
                      setPayTotalInstallments(Number(e.target.value))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm read-only:bg-slate-100"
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
                  !allowInstallmentPayment || payType === 'FULL'
                    ? remainingFine
                    : 0.01
                }
                max={remainingFine}
                readOnly={!allowInstallmentPayment || payType === 'FULL'}
                required
                value={
                  !allowInstallmentPayment || payType === 'FULL'
                    ? String(remainingFine)
                    : payAmount
                }
                onChange={(e) => setPayAmount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm read-only:bg-slate-100"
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
                placeholder="เช่น RCP-2569-10101-0001 หรือเลขอ้างอิงสลิปโอนเงิน"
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
                เหตุแห่งการส่งอัยการตามมาตรา 23 *
              </label>
              <select
                value={referralTrigger}
                onChange={(e) => {
                  const nextTrigger = e.target.value as 'OVERDUE' | 'OBJECTED';
                  setReferralTrigger(nextTrigger);
                  setApprovalRequestNotes(
                    nextTrigger === 'OVERDUE'
                      ? 'ผู้ถูกกล่าวหาไม่ชำระค่าปรับภายในกำหนด เอกสาร พหน.1, พหน.2-1 และพยานหลักฐานครบถ้วน ขอเสนอพิจารณาอนุมัติตามลำดับขั้นเพื่อส่งอัยการ ม.23'
                      : 'ผู้ถูกกล่าวหาปฏิเสธ/ไม่เห็นด้วยกับคำสั่งปรับเป็นพินัย พหน.2-1 และประสงค์ขอสู้คดีในชั้นศาล ขอเสนอพิจารณาอนุมัติตามลำดับขั้นเพื่อส่งอัยการ ม.23',
                  );
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="OVERDUE" disabled={!isPaymentOverdue}>
                  ไม่ชำระค่าปรับภายในกำหนดตาม พหน.2-1
                  {!isPaymentOverdue ? ' (ยังไม่พ้นกำหนดชำระ)' : ''}
                </option>
                <option value="OBJECTED">
                  ผู้ถูกกล่าวหาปฏิเสธ/โต้แย้งคำสั่งปรับ พหน.2-1 ขอสู้คดีในชั้นศาล (ส่งได้ทันที)
                </option>
              </select>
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
