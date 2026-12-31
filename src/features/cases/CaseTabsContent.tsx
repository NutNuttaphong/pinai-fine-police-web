import { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  Camera,
  Eye,
  EyeOff,
  FileStack,
  Receipt,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import {
  CaseDocument,
  FineCaseDetail,
  PaymentRecord,
  UserRole,
} from '../../shared/types/domain';
import {
  DOCUMENT_TYPE_LABELS,
  TICKET_TYPE_LABELS,
} from '../../shared/constants/domain';
import { hasPermission } from '../../shared/constants/permissions';
import { Modal } from '../../shared/components/Modal';
import { useToast } from '../../shared/components/ToastContext';
import {
  formatCurrency,
  formatThaiDate,
  formatThaiDateTime,
} from '../../shared/utils/format';
import {
  ReceiptPreviewData,
  ReceiptPreviewModal,
} from '../documents/ReceiptPreviewModal';
import { AuthenticatedEvidenceImage } from './AuthenticatedEvidenceImage';
import { EvidenceGallerySection } from './EvidenceGallerySection';

export type CaseDetailTab = 'info' | 'evidences' | 'docs' | 'payments';

interface CaseTabsContentProps {
  activeTab: CaseDetailTab;
  fineCase: FineCaseDetail;
  paidTotal: number;
  remainingFine: number;
  canManageEvidence: boolean;
  currentUserRole?: UserRole;
  onSelectTab: (tab: CaseDetailTab) => void;
  onPreviewDoc: (doc: CaseDocument) => void;
}

export function CaseTabsContent({
  activeTab,
  fineCase,
  paidTotal,
  remainingFine,
  canManageEvidence,
  currentUserRole,
  onSelectTab,
  onPreviewDoc,
}: CaseTabsContentProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [previewReceipt, setPreviewReceipt] =
    useState<ReceiptPreviewData | null>(null);

  // PDPA National ID Reveal state — reset immediately when switching cases (POT-03)
  const [revealModalOpen, setRevealModalOpen] = useState(false);
  const [revealReason, setRevealReason] = useState('');
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [revealError, setRevealError] = useState<string | null>(null);

  useEffect(() => {
    setRevealedId(null);
    setRevealModalOpen(false);
    setRevealReason('');
    setRevealError(null);
  }, [fineCase.id]);

  // Installment Plan Approval modal state
  const [installmentModalOpen, setInstallmentModalOpen] = useState(false);
  const [installmentDecision, setInstallmentDecision] = useState<
    'APPROVED' | 'REJECTED'
  >('APPROVED');
  const [approvedMonths, setApprovedMonths] = useState(
    fineCase.installmentRequestMonths ?? 3,
  );
  const [decisionNote, setDecisionNote] = useState('');
  const [installmentError, setInstallmentError] = useState<string | null>(null);

  // Reissue document confirmation modal state (prevents accidental 1-click v2 reissue & allows resetDueDays)
  const [reissueModalDocType, setReissueModalDocType] = useState<
    'PHN_1' | 'PHN_2_1' | null
  >(null);
  const [reissueNote, setReissueNote] = useState('');
  const [reissueResetDue, setReissueResetDue] = useState(false);
  const [reissueResetDays, setReissueResetDays] = useState(30);

  const reissueMutation = useMutation({
    mutationFn: ({
      docType,
      note,
      resetDueDays,
    }: {
      docType: 'PHN_1' | 'PHN_2_1';
      note: string;
      resetDueDays?: number;
    }) =>
      apiFetch<FineCaseDetail>(`/cases/${fineCase.id}/documents/reissue`, {
        method: 'POST',
        body: JSON.stringify({
          docType,
          note: note.trim() || 'ออกเอกสารฉบับปรับปรุงให้ตรงกับข้อมูลสำนวนล่าสุด',
          ...(docType === 'PHN_1' && resetDueDays ? { resetDueDays } : {}),
        }),
      }),
    onSuccess: (updated, { docType }) => {
      queryClient.setQueryData(['case-detail', fineCase.id], updated);
      setReissueModalDocType(null);
      setReissueNote('');
      setReissueResetDue(false);
      const newestDoc = updated.documents.find((d) => d.docType === docType);
      showToast({
        type: 'success',
        title: `ออกเอกสาร ${docType === 'PHN_1' ? 'พหน.1' : 'พหน.2-1'} ฉบับปรับปรุงสำเร็จ`,
        description: newestDoc
          ? `เลขที่ ${newestDoc.docNumber} (v${newestDoc.version})`
          : undefined,
        action: newestDoc
          ? {
              label: 'เปิดพิมพ์เอกสาร',
              onClick: () => onPreviewDoc(newestDoc),
            }
          : undefined,
      });
    },
    onError: (err) => {
      showToast({
        type: 'error',
        title: 'ไม่สามารถออกเอกสารฉบับปรับปรุงได้',
        description:
          err instanceof Error ? err.message : 'กรุณาลองใหม่อีกครั้ง',
      });
    },
  });

  const revealMutation = useMutation({
    mutationFn: (reason: string) =>
      apiFetch<{ nationalIdFormatted: string }>(
        `/cases/${fineCase.id}/reveal-national-id`,
        {
          method: 'POST',
          body: JSON.stringify({ reason }),
        },
      ),
    onSuccess: (data) => {
      setRevealedId(data.nationalIdFormatted);
      setRevealModalOpen(false);
      setRevealReason('');
      setRevealError(null);
      queryClient.invalidateQueries({ queryKey: ['case-detail', fineCase.id] });
      showToast({
        type: 'info',
        title: 'เปิดดูเลขประจำตัวประชาชนฉบับเต็มแล้ว',
        description: 'บันทึกประวัติการเข้าถึงลงใน PDPA Audit Log เรียบร้อยแล้ว',
      });
    },
    onError: (err) => {
      setRevealError(
        err instanceof Error ? err.message : 'ไม่สามารถเปิดดูเลขบัตรประชาชนได้',
      );
    },
  });

  const installmentMutation = useMutation({
    mutationFn: () =>
      apiFetch<FineCaseDetail>(`/cases/${fineCase.id}/installment-plan/decide`, {
        method: 'POST',
        body: JSON.stringify({
          decision: installmentDecision,
          approvedMonths:
            installmentDecision === 'APPROVED' ? approvedMonths : undefined,
          decisionNote: decisionNote.trim() || undefined,
        }),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['case-detail', fineCase.id], updated);
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({
        queryKey: ['cases-prosecution-installments'],
      });
      setInstallmentModalOpen(false);
      setDecisionNote('');
      setInstallmentError(null);
      showToast({
        type: 'success',
        title:
          installmentDecision === 'APPROVED'
            ? 'อนุมัติแผนผ่อนชำระและสร้างตารางงวดเรียบร้อยแล้ว'
            : 'บันทึกผลการไม่อนุมัติคำร้องขอผ่อนชำระแล้ว',
      });
    },
    onError: (err) => {
      setInstallmentError(
        err instanceof Error ? err.message : 'ไม่สามารถบันทึกผลการพิจารณาได้',
      );
    },
  });

  const openReceiptPreview = (p: PaymentRecord) => {
    setPreviewReceipt({
      referenceNo: p.referenceNo,
      receiptVerificationCode: p.receiptVerificationCode,
      paymentType: p.paymentType,
      installmentNo: p.installmentNo,
      totalInstallments: p.totalInstallments,
      amount: p.amount,
      paidAt: p.paidAt,
      recordedByName: `${p.recordedBy.rank} ${p.recordedBy.fullName}`,
      caseNumber: fineCase.caseNumber,
      stationName: fineCase.station.name,
      province: fineCase.station.province,
      accusedName: fineCase.accused?.fullName || '-',
      accusedNationalIdMasked: fineCase.accused?.nationalIdMasked || '-',
      licensePlate: fineCase.licensePlate,
      offenseTitle: fineCase.offenseTitle,
      fineAmount: fineCase.fineAmount,
    });
  };

  const handleRevealSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (revealReason.trim().length < 5) {
      setRevealError('กรุณาระบุเหตุผลในการเปิดดูอย่างน้อย 5 ตัวอักษร');
      return;
    }
    revealMutation.mutate(revealReason.trim());
  };

  const handleInstallmentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (installmentDecision === 'REJECTED' && !decisionNote.trim()) {
      setInstallmentError('กรุณาระบุเหตุผลในการไม่อนุมัติ');
      return;
    }
    installmentMutation.mutate();
  };
  const canModifyEvidence =
    canManageEvidence &&
    fineCase.status !== 'PAID_CLOSED' &&
    fineCase.status !== 'DISMISSED' &&
    fineCase.status !== 'CANCELLED' &&
    fineCase.status !== 'REFERRED_PROSECUTOR';

  if (activeTab === 'evidences') {
    return (
      <EvidenceGallerySection
        fineCase={fineCase}
        canUpload={canModifyEvidence}
        canDelete={canModifyEvidence}
      />
    );
  }

  if (activeTab === 'docs') {
    const isCaseOpen =
      fineCase.status !== 'PAID_CLOSED' &&
      fineCase.status !== 'DISMISSED' &&
      fineCase.status !== 'CANCELLED' &&
      fineCase.status !== 'REFERRED_PROSECUTOR';
    const hasPhn1 = fineCase.documents.some((d) => d.docType === 'PHN_1');
    const hasPhn21 = fineCase.documents.some((d) => d.docType === 'PHN_2_1');
    const prosecutionDoc = fineCase.documents.find(
      (d) => d.docType === 'PROSECUTION_SUMMARY',
    );
    const canReissuePhn1 =
      hasPhn1 &&
      !fineCase.orderIssuedAt &&
      fineCase.status !== 'ORDER_ISSUED' &&
      fineCase.status !== 'INSTALLMENT_ACTIVE' &&
      fineCase.status !== 'PENDING_PROSECUTION_APPROVAL' &&
      hasPermission(currentUserRole, 'NOTICE_ISSUE');
    const canReissuePhn21 =
      hasPhn21 && hasPermission(currentUserRole, 'ORDER_ISSUE');

    const handleOpenFullDossier = () => {
      if (prosecutionDoc) {
        onPreviewDoc(prosecutionDoc);
        return;
      }
      onPreviewDoc({
        id: `draft-dossier-${fineCase.id}`,
        docType: 'PROSECUTION_SUMMARY',
        docNumber: fineCase.prosecutorRefNo || fineCase.caseNumber,
        version: 1,
        verificationCode: null,
        payloadJson: JSON.stringify({ isDraftPreview: true }),
        issuedAt: fineCase.referredAt || new Date().toISOString(),
        issuedBy: fineCase.officer,
      });
    };

    const canShowProsecutionDossierCard =
      currentUserRole !== 'FINANCE' &&
      currentUserRole !== 'ADMIN' &&
      fineCase.status !== 'DRAFT' &&
      fineCase.status !== 'CANCELLED' &&
      fineCase.status !== 'DISMISSED';

    return (
      <div className="space-y-4">
        {/* Full Royal Thai Police 9-Page Prosecution Dossier Shortcut */}
        {canShowProsecutionDossierCard && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-police-900/20 bg-police-900/5 px-4 py-3 text-xs text-police-950">
            <div className="flex items-center gap-2">
              <FileStack className="h-4 w-4 shrink-0 text-police-900" />
              <span>
                <strong>ชุดสำนวนพินัยจราจร (แบบ พน. ๔-๑)</strong> — ใบปะหน้า,
                รายละเอียดสำนวน, สำเนาใบสั่ง
                {fineCase.evidences.length > 0 ? ', ภาพถ่าย' : ''}, หนังสือแจ้ง
                และบัญชีสำนวน (
                {fineCase.evidences.length > 0 ? '๙' : '๘'} หน้า A4)
              </span>
            </div>
            <button
              type="button"
              onClick={handleOpenFullDossier}
              className="inline-flex items-center gap-1.5 rounded-lg bg-police-900 px-3.5 py-1.5 font-semibold text-white hover:bg-police-800"
            >
              <FileStack className="h-3.5 w-3.5" />
              {prosecutionDoc
                ? `เปิดพิมพ์ชุดสำนวนส่งอัยการ (PDF ${fineCase.evidences.length > 0 ? '๙' : '๘'} หน้า)`
                : `ดูตัวอย่างชุดสำนวนพินัย (PDF ${fineCase.evidences.length > 0 ? '๙' : '๘'} หน้า)`}
            </button>
          </div>
        )}

        {isCaseOpen && (canReissuePhn1 || canReissuePhn21) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-police-900">
              <span>
                หากมีการแก้ไขข้อมูลสำนวน สามารถออกเอกสารฉบับปรับปรุง (v2+) พร้อมรหัส QR ใหม่ได้
              </span>
              <div className="flex gap-2">
                {canReissuePhn1 && (
                  <button
                    type="button"
                    disabled={reissueMutation.isPending}
                    onClick={() => {
                      setReissueNote('');
                      setReissueResetDue(false);
                      setReissueResetDays(30);
                      setReissueModalDocType('PHN_1');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-police-900 px-3 py-1.5 font-semibold text-white hover:bg-police-800 disabled:opacity-60"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    ออก พหน.1 ฉบับปรับปรุง
                  </button>
                )}
                {canReissuePhn21 && (
                  <button
                    type="button"
                    disabled={reissueMutation.isPending}
                    onClick={() => {
                      setReissueNote('');
                      setReissueResetDue(false);
                      setReissueModalDocType('PHN_2_1');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    ออก พหน.2-1 ฉบับปรับปรุง
                  </button>
                )}
              </div>
            </div>
          )}

        <Modal
          open={reissueModalDocType !== null}
          onClose={() => setReissueModalDocType(null)}
          title={
            reissueModalDocType === 'PHN_1'
              ? 'ยืนยันออกหนังสือแจ้งข้อกล่าวหา พหน.1 ฉบับปรับปรุง (v2+)'
              : 'ยืนยันออกคำสั่งปรับ พหน.2-1 ฉบับปรับปรุง (v2+)'
          }
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!reissueModalDocType) return;
              reissueMutation.mutate({
                docType: reissueModalDocType,
                note: reissueNote,
                resetDueDays:
                  reissueModalDocType === 'PHN_1' && reissueResetDue
                    ? reissueResetDays
                    : undefined,
              });
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700">
                เหตุผลในการออกเอกสารฉบับปรับปรุง *
              </label>
              <textarea
                rows={3}
                required
                value={reissueNote}
                onChange={(e) => setReissueNote(e.target.value)}
                placeholder="เช่น แก้ไขที่อยู่จัดส่ง/สถานที่เกิดเหตุตามคำสั่งส่งกลับแก้ไข"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {reissueModalDocType === 'PHN_1' && (
              <div className="space-y-2 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs">
                <label className="flex cursor-pointer items-center gap-2 font-medium text-police-900">
                  <input
                    type="checkbox"
                    checked={reissueResetDue}
                    onChange={(e) => setReissueResetDue(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300"
                  />
                  รีเซ็ตวันครบกำหนดชี้แจงใหม่ (กรณีแก้ไขสาระสำคัญหรือจัดส่งใหม่)
                </label>
                {reissueResetDue && (
                  <div className="pt-1">
                    <label className="block text-[11px] text-slate-600">
                      ระยะเวลาชี้แจงใหม่ (30–90 วัน)
                    </label>
                    <input
                      type="number"
                      min={30}
                      max={90}
                      value={reissueResetDays}
                      onChange={(e) =>
                        setReissueResetDays(Number(e.target.value))
                      }
                      className="mt-1 w-32 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReissueModalDocType(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={reissueMutation.isPending}
                className="rounded-lg bg-police-900 px-4 py-2 text-xs font-semibold text-white hover:bg-police-800 disabled:opacity-60"
              >
                {reissueMutation.isPending
                  ? 'กำลังออกเอกสาร...'
                  : 'ยืนยันออกฉบับปรับปรุง'}
              </button>
            </div>
          </form>
        </Modal>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          {fineCase.documents.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              ยังไม่มีการออกเอกสารทางกฎหมายในสำนวนนี้
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {fineCase.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-semibold text-police-900">
                      <span>{DOCUMENT_TYPE_LABELS[doc.docType]}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        v{doc.version}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      เลขที่ {doc.docNumber} • ออกโดย {doc.issuedBy.rank}{' '}
                      {doc.issuedBy.fullName} เมื่อ{' '}
                      {formatThaiDateTime(doc.issuedAt)}
                    </div>
                    {doc.verificationCode && (
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-emerald-700">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span className="font-mono">{doc.verificationCode}</span>
                        <Link
                          to={`/verify/${doc.verificationCode}`}
                          target="_blank"
                          className="underline hover:text-emerald-900"
                        >
                          ตรวจ QR
                        </Link>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onPreviewDoc(doc)}
                    className="inline-flex items-center justify-center rounded-lg border border-police-700 px-3.5 py-1.5 text-xs font-semibold text-police-900 hover:bg-sky-50"
                  >
                    เปิดดู / พิมพ์เอกสาร
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'payments') {
    const schedules = fineCase.installments ?? [];
    const nowMs = Date.now();
    return (
      <div className="space-y-5">
        {schedules.length > 0 && (
          <div className="rounded-xl border border-orange-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-police-900">
                <CalendarClock className="h-4 w-4 text-orange-600" />
                ตารางงวดผ่อนชำระค่าปรับรายเดือน ({schedules.length} งวด)
              </h3>
              {fineCase.installmentDecisionNote && (
                <span className="text-xs text-slate-500">
                  {fineCase.installmentDecisionNote}
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">งวดที่</th>
                    <th className="py-2 pr-3">กำหนดชำระ</th>
                    <th className="py-2 pr-3">ยอดที่ต้องชำระ</th>
                    <th className="py-2 pr-3">สถานะ</th>
                    <th className="py-2">วันที่ชำระจริง</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schedules.map((row) => {
                    const isOverdue =
                      row.status !== 'PAID' &&
                      new Date(row.dueDate).getTime() < nowMs;
                    return (
                      <tr key={row.id}>
                        <td className="py-2.5 pr-3 font-semibold text-police-900">
                          งวดที่ {row.installmentNo}/{schedules.length}
                        </td>
                        <td className="py-2.5 pr-3">
                          {formatThaiDate(row.dueDate)}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold">
                          {formatCurrency(row.amount)}
                        </td>
                        <td className="py-2.5 pr-3">
                          {row.status === 'PAID' ? (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                              ชำระแล้ว
                            </span>
                          ) : isOverdue ? (
                            <span className="rounded-full bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                              เกินกำหนดชำระ
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                              รอชำระ
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 text-slate-500">
                          {row.paidAt ? formatThaiDateTime(row.paidAt) : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          {fineCase.payments.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              ยังไม่มีประวัติการชำระค่าปรับ
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-3">เลขใบเสร็จ / อ้างอิง</th>
                    <th className="py-2 pr-3">ประเภท</th>
                    <th className="py-2 pr-3">จำนวนเงิน</th>
                    <th className="py-2 pr-3">ผู้บันทึก</th>
                    <th className="py-2 pr-3">วันที่ชำระ</th>
                    <th className="py-2 text-right">ใบเสร็จอิเล็กทรอนิกส์</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fineCase.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-3">
                        <div className="font-mono text-xs font-semibold">
                          {p.referenceNo}
                        </div>
                        {p.receiptVerificationCode && (
                          <div className="font-mono text-[11px] text-emerald-700">
                            QR: {p.receiptVerificationCode}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        {p.paymentType === 'FULL'
                          ? 'ชำระเต็มจำนวน'
                          : `ผ่อนชำระ (งวด ${p.installmentNo}/${p.totalInstallments})`}
                      </td>
                      <td className="py-3 pr-3 font-semibold text-emerald-700">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-600">
                        {p.recordedBy.rank} {p.recordedBy.fullName}
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-600">
                        {formatThaiDateTime(p.paidAt)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openReceiptPreview(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-600 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          พิมพ์ใบเสร็จ
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <ReceiptPreviewModal
          receipt={previewReceipt}
          onClose={() => setPreviewReceipt(null)}
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-police-900">
            รายละเอียดความผิดและเหตุการณ์
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">เลขใบสั่ง PTM</dt>
              <dd className="mt-0.5 font-medium">
                {fineCase.ptmTicketNo || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">ประเภทใบสั่ง</dt>
              <dd className="mt-0.5 font-medium">
                {TICKET_TYPE_LABELS[fineCase.ticketType]}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">ฐานความผิด</dt>
              <dd className="mt-0.5 font-medium">
                [{fineCase.offenseCode}] {fineCase.offenseTitle}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">มาตรากฎหมาย</dt>
              <dd className="mt-0.5 text-slate-700">
                {fineCase.offenseLawSection}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">วันเวลาที่เกิดเหตุ</dt>
              <dd className="mt-0.5">{formatThaiDateTime(fineCase.incidentAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">ทะเบียนรถ / ประเภท</dt>
              <dd className="mt-0.5 font-medium">
                {fineCase.licensePlate} ({fineCase.vehicleType})
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">สถานที่เกิดเหตุ</dt>
              <dd className="mt-0.5">{fineCase.location}</dd>
            </div>
          </dl>
        </section>

        {/* Quick Evidence Preview Strip */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-police-900">
              <Camera className="h-4 w-4 text-police-700" />
              รูปภาพประกอบความผิด ({fineCase.evidences.length} รูป)
            </h2>
            {(fineCase.evidences.length > 0 || canModifyEvidence) && (
              <button
                type="button"
                onClick={() => onSelectTab('evidences')}
                className="text-xs font-semibold text-police-700 hover:underline"
              >
                {fineCase.evidences.length > 0
                  ? canModifyEvidence
                    ? 'จัดการ / ดูภาพทั้งหมด'
                    : 'ดูภาพทั้งหมด'
                  : '+ เพิ่มรูปภาพหลักฐาน'}
              </button>
            )}
          </div>
          {fineCase.evidences.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              {canModifyEvidence
                ? 'ยังไม่มีรูปภาพแนบในสำนวนนี้ สามารถคลิก "+ เพิ่มรูปภาพหลักฐาน" เพื่ออัปโหลดได้'
                : 'ยังไม่มีรูปภาพแนบในสำนวนนี้'}
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {fineCase.evidences.slice(0, 4).map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectTab('evidences')}
                  className="aspect-video overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                >
                  <AuthenticatedEvidenceImage
                    caseId={fineCase.id}
                    evidenceId={ev.id}
                    alt={ev.caption || ev.originalName}
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        {fineCase.explanationText && (
          <section className="rounded-xl border border-violet-200 bg-violet-50/50 p-5">
            <h2 className="text-sm font-semibold text-violet-900">
              คำชี้แจงของผู้ถูกกล่าวหา ({formatThaiDate(fineCase.explanationAt)})
            </h2>
            <p className="mt-2 text-sm text-slate-800">
              {fineCase.explanationText}
            </p>
          </section>
        )}

        {(fineCase.installmentRequestNote ||
          (fineCase.status === 'ORDER_ISSUED' &&
            hasPermission(currentUserRole, 'INSTALLMENT_APPROVE'))) && (
          <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-amber-900">
                    คำร้องและแผนผ่อนชำระค่าปรับ
                  </h2>
                  {fineCase.installmentRequestStatus === 'PENDING' && (
                    <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-950">
                      รออนุมัติจากหัวหน้างาน
                    </span>
                  )}
                  {fineCase.installmentRequestStatus === 'APPROVED' && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      อนุมัติแผนผ่อนชำระแล้ว ({fineCase.installmentRequestMonths} งวด)
                    </span>
                  )}
                  {fineCase.installmentRequestStatus === 'REJECTED' && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                      ไม่อนุมัติคำร้อง
                    </span>
                  )}
                </div>
                {fineCase.installmentRequestNote ? (
                  <p className="mt-2 text-sm text-slate-800">
                    {fineCase.installmentRequestNote}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-slate-600">
                    หัวหน้างานจราจรสามารถอนุมัติแผนผ่อนชำระรายเดือนได้ทั้งกรณีคำร้องออนไลน์และผู้ถูกกล่าวหามายื่นคำร้องที่สถานี (Walk-in) โดยวันครบกำหนดงวดสุดท้ายต้องไม่เกินอายุความ 1 ปี
                  </p>
                )}
                {fineCase.installmentDecisionNote && (
                  <p className="mt-1 text-xs text-slate-600">
                    ผลการพิจารณา: {fineCase.installmentDecisionNote}
                  </p>
                )}
              </div>

              {fineCase.status === 'ORDER_ISSUED' &&
                hasPermission(currentUserRole, 'INSTALLMENT_APPROVE') &&
                fineCase.installmentRequestStatus !== 'APPROVED' && (
                  <button
                    type="button"
                    onClick={() => {
                      const maxByPresc = fineCase.prescriptionDueAt
                        ? Math.floor(
                            (new Date(fineCase.prescriptionDueAt).getTime() -
                              Date.now()) /
                              (30 * 86400000),
                          )
                        : 6;
                      const maxAllowed = Math.min(6, Math.max(2, maxByPresc));
                      setApprovedMonths(
                        Math.min(
                          maxAllowed,
                          Math.max(2, fineCase.installmentRequestMonths ?? 3),
                        ),
                      );
                      setInstallmentDecision('APPROVED');
                      setDecisionNote('');
                      setInstallmentError(null);
                      setInstallmentModalOpen(true);
                    }}
                    className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    พิจารณาแผนผ่อนชำระ
                  </button>
                )}
            </div>
          </section>
        )}

        {fineCase.dismissReason && (
          <section
            className={`rounded-xl border p-5 ${
              fineCase.status === 'CANCELLED'
                ? 'border-slate-300 bg-slate-50'
                : 'border-teal-200 bg-teal-50/50'
            }`}
          >
            <h2
              className={`text-sm font-semibold ${
                fineCase.status === 'CANCELLED'
                  ? 'text-slate-800'
                  : 'text-teal-900'
              }`}
            >
              {fineCase.status === 'CANCELLED'
                ? 'เหตุผลการยกเลิกสำนวนร่าง'
                : 'เหตุผลการสั่งยุติเรื่อง'}
            </h2>
            <p className="mt-2 text-sm text-slate-800">
              {fineCase.dismissReason}
            </p>
          </section>
        )}

        {fineCase.prosecutorRefNo && (
          <section className="rounded-xl border border-rose-200 bg-rose-50/50 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-rose-900">
                  ข้อมูลการส่งสำนวนพนักงานอัยการ (เลขส่ง {fineCase.prosecutorRefNo})
                </h2>
                <p className="mt-2 text-sm text-slate-800">
                  {fineCase.prosecutorNotes}
                </p>
                <div className="mt-2 text-xs text-rose-700">
                  วันที่ส่งสำนวน: {formatThaiDateTime(fineCase.referredAt)}
                </div>
              </div>
              {(() => {
                const pDoc = fineCase.documents.find(
                  (d) => d.docType === 'PROSECUTION_SUMMARY',
                );
                if (!pDoc) return null;
                return (
                  <button
                    type="button"
                    onClick={() => onPreviewDoc(pDoc)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-police-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-police-800"
                  >
                    <FileStack className="h-3.5 w-3.5" />
                    พิมพ์ชุดสำนวนส่งอัยการ (PDF ๙ หน้า)
                  </button>
                );
              })()}
            </div>
          </section>
        )}
      </div>

      {/* Side summary */}
      <div className="space-y-5">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-police-900">
            ข้อมูลผู้ถูกกล่าวหา
          </h2>
          <dl className="mt-3 space-y-2.5 text-sm">
            <div>
              <dt className="text-xs text-slate-500">ชื่อ-นามสกุล</dt>
              <dd className="font-semibold text-slate-900">
                {fineCase.accused?.fullName || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">เลขบัตรประชาชน (PDPA)</dt>
              <dd className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-700">
                <span>
                  {revealedId || fineCase.accused?.nationalIdMasked || '-'}
                </span>
                {fineCase.accused &&
                  hasPermission(currentUserRole, 'PII_REVEAL') &&
                  (revealedId ? (
                    <button
                      type="button"
                      onClick={() => setRevealedId(null)}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5 font-sans text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                    >
                      <EyeOff className="h-3 w-3" />
                      ซ่อน
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setRevealReason('');
                        setRevealError(null);
                        setRevealModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded border border-police-200 bg-sky-50 px-2 py-0.5 font-sans text-[11px] font-semibold text-police-800 hover:bg-sky-100"
                    >
                      <Eye className="h-3 w-3" />
                      เปิดดูฉบับเต็ม
                    </button>
                  ))}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">ที่อยู่</dt>
              <dd className="text-xs text-slate-700">
                {fineCase.accused?.address || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">โทรศัพท์</dt>
              <dd className="text-xs text-slate-700">
                {fineCase.accused?.phone || '-'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-police-900">
            สรุปค่าปรับและกรอบเวลา
          </h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">ค่าปรับเป็นพินัย</dt>
              <dd className="font-semibold">
                {formatCurrency(fineCase.fineAmount)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">ชำระแล้ว</dt>
              <dd className="font-semibold text-emerald-700">
                {formatCurrency(paidTotal)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2">
              <dt className="text-slate-600">ยอดคงค้าง</dt>
              <dd className="font-bold text-police-900">
                {formatCurrency(remainingFine)}
              </dd>
            </div>
            <div className="space-y-1 pt-2 text-xs text-slate-500">
              <div>ครบกำหนดชี้แจง: {formatThaiDate(fineCase.explanationDueAt)}</div>
              {fineCase.noticeDeliveredAt && (
                <div className="text-sky-700">
                  รับ พหน.1 (ป.133 ก.): {formatThaiDate(fineCase.noticeDeliveredAt)}
                </div>
              )}
              <div>ครบกำหนดชำระ: {formatThaiDate(fineCase.paymentDueAt)}</div>
              {fineCase.orderDeliveredAt && (
                <div className="text-sky-700">
                  รับ พหน.2-1 (ป.133 ก.): {formatThaiDate(fineCase.orderDeliveredAt)}
                </div>
              )}
              {fineCase.postalTrackingNo && (
                <div className="font-mono text-[11px] text-slate-600">
                  เลขไปรษณีย์: {fineCase.postalTrackingNo}
                </div>
              )}
              {fineCase.prescriptionDueAt && (() => {
                const daysLeft = Math.ceil(
                  (new Date(fineCase.prescriptionDueAt).getTime() - Date.now()) /
                    86400000,
                );
                const isClosed =
                  fineCase.status === 'PAID_CLOSED' ||
                  fineCase.status === 'DISMISSED' ||
                  fineCase.status === 'CANCELLED' ||
                  fineCase.status === 'REFERRED_PROSECUTOR';
                const isUrgent = !isClosed && daysLeft <= 30;
                return (
                  <div
                    className={`flex items-center gap-1 ${
                      isUrgent ? 'font-semibold text-rose-700' : ''
                    }`}
                  >
                    {isUrgent && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
                    <span>
                      อายุความ (1 ปี): {formatThaiDate(fineCase.prescriptionDueAt)}
                      {isUrgent
                        ? daysLeft <= 0
                          ? ' (ขาดอายุความแล้ว!)'
                          : ` (เหลือ ${daysLeft} วัน)`
                        : ''}
                    </span>
                  </div>
                );
              })()}
              <div className="pt-1">
                ผู้รับผิดชอบ: {fineCase.officer.rank} {fineCase.officer.fullName}
              </div>
            </div>
          </dl>
        </section>
      </div>

      {/* PDPA Reveal National ID Modal */}
      <Modal
        open={revealModalOpen}
        onClose={() => setRevealModalOpen(false)}
        title="เปิดดูเลขประจำตัวประชาชนฉบับเต็ม (PDPA Audit)"
      >
        <form onSubmit={handleRevealSubmit} className="space-y-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            การเปิดดูข้อมูลส่วนบุคคลฉบับเต็มจะถูกบันทึกชื่อผู้ใช้งาน เวลา IP และเหตุผลลงใน Audit Log อย่างถาวรตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล
          </div>
          {revealError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {revealError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700">
              เหตุผลความจำเป็นในการเปิดดูข้อมูล *
            </label>
            <textarea
              rows={3}
              required
              value={revealReason}
              onChange={(e) => setRevealReason(e.target.value)}
              placeholder="เช่น ตรวจสอบยืนยันตัวตนเพื่อจัดทำหนังสือนำส่งพนักงานอัยการตามมาตรา 23"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRevealModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={revealMutation.isPending}
              className="rounded-lg bg-police-900 px-4 py-2 text-xs font-semibold text-white hover:bg-police-800 disabled:opacity-60"
            >
              {revealMutation.isPending ? 'กำลังตรวจสอบ...' : 'ยืนยันเปิดดูข้อมูล'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Installment Plan Approval Modal */}
      <Modal
        open={installmentModalOpen}
        onClose={() => setInstallmentModalOpen(false)}
        title="พิจารณาอนุมัติแผนผ่อนชำระค่าปรับเป็นพินัย"
      >
        <form onSubmit={handleInstallmentSubmit} className="space-y-4">
          {installmentError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {installmentError}
            </div>
          )}
          {fineCase.installmentRequestStatus === 'PENDING' ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setInstallmentDecision('APPROVED')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  installmentDecision === 'APPROVED'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                อนุมัติแผนผ่อนชำระ
              </button>
              <button
                type="button"
                onClick={() => setInstallmentDecision('REJECTED')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  installmentDecision === 'REJECTED'
                    ? 'border-rose-600 bg-rose-50 text-rose-800'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                ไม่อนุมัติคำร้อง
              </button>
            </div>
          ) : (
            <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-police-900">
              โหมดอนุมัติแผนผ่อนชำระแบบ Walk-in (ผู้ถูกกล่าวหามายื่นคำร้องที่สถานีตำรวจ)
            </div>
          )}

          {installmentDecision === 'APPROVED' && (() => {
            const maxMonthsByPrescription = fineCase.prescriptionDueAt
              ? Math.floor(
                  (new Date(fineCase.prescriptionDueAt).getTime() - Date.now()) /
                    (30 * 86400000),
                )
              : 6;
            const cappedMaxMonths = Math.min(6, Math.max(0, maxMonthsByPrescription));
            const belowMinAmount = remainingFine < 500;
            return (
              <div className="space-y-2">
                {belowMinAmount && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                    ยอดค่าปรับคงค้างต่ำกว่า 500 บาท ({formatCurrency(remainingFine)}) ไม่เข้าเงื่อนไขการอนุมัติผ่อนชำระรายเดือน
                  </div>
                )}
                {!belowMinAmount && cappedMaxMonths < 6 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {cappedMaxMonths < 2
                      ? `ไม่สามารถอนุมัติผ่อนชำระได้ เนื่องจากอายุความคดีครบกำหนดวันที่ ${formatThaiDate(fineCase.prescriptionDueAt)} (เหลือน้อยกว่า 60 วัน)`
                      : `จำกัดจำนวนงวดสูงสุด ${cappedMaxMonths} งวด เพื่อไม่ให้งวดสุดท้ายเกินอายุความคดี 1 ปี (${formatThaiDate(fineCase.prescriptionDueAt)})`}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    จำนวนงวดที่อนุมัติ (รายเดือน 2–6 งวด)
                  </label>
                  <select
                    value={approvedMonths}
                    onChange={(e) => setApprovedMonths(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {[2, 3, 4, 5, 6].map((m) => (
                      <option
                        key={m}
                        value={m}
                        disabled={m > cappedMaxMonths}
                      >
                        {m} งวด (งวดละประมาณ {formatCurrency(remainingFine / m)})
                        {m > cappedMaxMonths ? ' — เกินอายุความ 1 ปี' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })()}

          <div>
            <label className="block text-xs font-medium text-slate-700">
              หมายเหตุ / เหตุผลการพิจารณา{' '}
              {installmentDecision === 'REJECTED' ? '*' : '(ถ้ามี)'}
            </label>
            <textarea
              rows={3}
              required={installmentDecision === 'REJECTED'}
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              placeholder={
                installmentDecision === 'APPROVED'
                  ? 'เช่น อนุมัติผ่อนชำระรายเดือนตามหลักฐานรายได้'
                  : 'ระบุเหตุผลการไม่อนุมัติคำร้อง...'
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setInstallmentModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={
                installmentMutation.isPending ||
                (installmentDecision === 'APPROVED' &&
                  (remainingFine < 500 ||
                    (Boolean(fineCase.prescriptionDueAt) &&
                      Math.floor(
                        (new Date(fineCase.prescriptionDueAt!).getTime() -
                          Date.now()) /
                          (30 * 86400000),
                      ) < 2)))
              }
              className="rounded-lg bg-police-900 px-4 py-2 text-xs font-semibold text-white hover:bg-police-800 disabled:opacity-60"
            >
              {installmentMutation.isPending
                ? 'กำลังบันทึก...'
                : 'ยืนยันผลการพิจารณา'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
