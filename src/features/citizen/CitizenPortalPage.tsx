import { ChangeEvent, FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  Camera,
  CheckCircle2,
  CreditCard,
  FileText,
  MessageSquareText,
  Receipt,
  Search,
  Shield,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { CitizenCaseView } from '../../shared/types/domain';
import { DOCUMENT_TYPE_LABELS } from '../../shared/constants/domain';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { QrCodeImage } from '../../shared/components/QrCodeImage';
import {
  ReceiptPreviewData,
  ReceiptPreviewModal,
} from '../documents/ReceiptPreviewModal';
import {
  formatCurrency,
  formatThaiDate,
  formatThaiDateTime,
} from '../../shared/utils/format';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export function CitizenPortalPage() {
  const [referenceNo, setReferenceNo] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [citizenToken, setCitizenToken] = useState<string | null>(null);
  const [caseData, setCaseData] = useState<CitizenCaseView | null>(null);

  // Forms
  const [explanationText, setExplanationText] = useState('');
  const [proofFiles, setProofFiles] = useState<File[]>([]);
  const [proofCaption, setProofCaption] = useState('');
  const [requestedMonths, setRequestedMonths] = useState(3);
  const [installmentReason, setInstallmentReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [previewReceipt, setPreviewReceipt] =
    useState<ReceiptPreviewData | null>(null);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/citizen/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referenceNo, nationalId }),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(
          Array.isArray(body.message)
            ? body.message.join(', ')
            : body.message || 'ไม่พบข้อมูลสำนวน',
        );
      }
      setCitizenToken(body.citizenToken);
      setCaseData(body.case);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถตรวจสอบข้อมูลได้');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitExplanation = async (e: FormEvent) => {
    e.preventDefault();
    if (!caseData || !citizenToken) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/citizen/cases/${caseData.id}/explanation`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${citizenToken}`,
          },
          body: JSON.stringify({ explanationText }),
        },
      );
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || 'ยื่นคำชี้แจงไม่สำเร็จ');
      }
      setCaseData(body);
      setExplanationText('');
      setSuccessMsg('ยื่นคำชี้แจงข้อกล่าวหาออนไลน์เรียบร้อยแล้ว เจ้าหน้าที่จะดำเนินการพิจารณาต่อไป');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProofFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 3) {
      setError('แนบรูปภาพหลักฐานได้สูงสุด 3 รูป');
      return;
    }
    setError(null);
    setProofFiles(files);
  };

  const handleUploadCitizenProof = async (e: FormEvent) => {
    e.preventDefault();
    if (!caseData || !citizenToken || proofFiles.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const formData = new FormData();
      proofFiles.forEach((f) => formData.append('files', f));
      if (proofCaption.trim()) {
        formData.append('caption', proofCaption.trim());
      }
      const res = await fetch(
        `${API_BASE}/citizen/cases/${caseData.id}/explanation-evidences`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${citizenToken}` },
          body: formData,
        },
      );
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || 'อัปโหลดรูปภาพหลักฐานไม่สำเร็จ');
      }
      setCaseData(body);
      setProofFiles([]);
      setProofCaption('');
      setSuccessMsg('แนบรูปภาพหลักฐานประกอบคำชี้แจงเรียบร้อยแล้ว');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestInstallment = async (e: FormEvent) => {
    e.preventDefault();
    if (!caseData || !citizenToken) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE}/citizen/cases/${caseData.id}/installment-request`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${citizenToken}`,
          },
          body: JSON.stringify({
            requestedMonths: Number(requestedMonths),
            reason: installmentReason,
          }),
        },
      );
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || 'ส่งคำร้องขอผ่อนชำระไม่สำเร็จ');
      }
      setCaseData(body);
      setInstallmentReason('');
      setSuccessMsg('ยื่นคำร้องขอผ่อนชำระค่าปรับเรียบร้อยแล้ว');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-police-900 text-white shadow-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500/20 ring-1 ring-gold-500/50">
              <Shield className="h-6 w-6 text-gold-400" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wide">
                PINAI FINE POLICE — CITIZEN PORTAL
              </div>
              <div className="text-xs text-slate-300">
                ระบบตรวจสอบสถานะใบสั่งพินัย ยื่นคำชี้แจง และขอผ่อนชำระสำหรับประชาชน
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Link
              to="/verify"
              className="rounded-lg border border-white/20 px-3 py-1.5 hover:bg-white/10"
            >
              ตรวจ QR เอกสาร
            </Link>
            <Link
              to="/login"
              className="rounded-lg bg-gold-500 px-3 py-1.5 font-semibold text-police-950 hover:bg-gold-400"
            >
              สำหรับเจ้าหน้าที่
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        {/* Lookup Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h1 className="text-lg font-bold text-police-900">
            ตรวจสอบสถานะสำนวนพินัยจราจร
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            กรอกเลขที่ใบสั่ง PTM หรือเลขที่สำนวนพินัย คู่กับเลขประจำตัวประชาชน 13 หลักเพื่อยืนยันตัวตนตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA)
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form
            onSubmit={handleLookup}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700">
                เลขใบสั่ง PTM หรือ เลขสำนวน *
              </label>
              <input
                type="text"
                required
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="เช่น PTM-6900182441"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                เลขประจำตัวประชาชน 13 หลัก *
              </label>
              <input
                type="text"
                required
                maxLength={13}
                value={nationalId}
                onChange={(e) =>
                  setNationalId(e.target.value.replace(/\D/g, ''))
                }
                placeholder="ตัวเลข 13 หลัก"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-police-900 px-4 py-2 text-sm font-semibold text-white hover:bg-police-800 disabled:opacity-60"
              >
                <Search className="h-4 w-4" />
                {loading ? 'กำลังตรวจสอบ...' : 'ตรวจสอบข้อมูล'}
              </button>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-slate-500">
            <span>ตัวอย่างสำหรับทดสอบ:</span>
            <button
              type="button"
              onClick={() => {
                setReferenceNo('PTM-6900182441');
                setNationalId('1100701234567');
              }}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-police-700 hover:bg-sky-50"
            >
              PTM-6900182441 (รอชี้แจง พหน.1)
            </button>
            <button
              type="button"
              onClick={() => {
                setReferenceNo('PTM-6900171120');
                setNationalId('3100501122334');
              }}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-police-700 hover:bg-sky-50"
            >
              PTM-6900171120 (ออก พหน.2-1 แล้ว)
            </button>
          </div>
        </section>

        {/* Case Details */}
        {caseData && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <div className="text-lg font-bold text-police-900">
                    สำนวน {caseData.caseNumber}
                  </div>
                  <div className="text-xs text-slate-500">
                    {caseData.station.name} ({caseData.station.province}) • เลขใบสั่ง{' '}
                    {caseData.ptmTicketNo || '-'}
                  </div>
                </div>
                <StatusBadge status={caseData.status} />
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">ผู้ถูกกล่าวหา</dt>
                  <dd className="font-semibold text-slate-900">
                    {caseData.accused?.fullName} (
                    <span className="font-mono text-xs">
                      {caseData.accused?.nationalIdMasked}
                    </span>
                    )
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">ทะเบียนรถ</dt>
                  <dd className="font-semibold">{caseData.licensePlate}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500">ข้อกล่าวหา</dt>
                  <dd className="font-medium">{caseData.offenseTitle}</dd>
                  <dd className="text-xs text-slate-500">
                    {caseData.offenseLawSection}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">วันและเวลาที่เกิดเหตุ</dt>
                  <dd className="font-medium text-slate-800">
                    {formatThaiDateTime(caseData.incidentAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">สถานที่เกิดเหตุ</dt>
                  <dd>{caseData.location}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500">ยอดค่าปรับคงค้าง</dt>
                  <dd className="text-base font-bold text-police-900">
                    {formatCurrency(caseData.remainingFine)}
                  </dd>
                </div>
              </dl>

              {/* PromptPay QR for Payable cases */}
              {(caseData.status === 'ORDER_ISSUED' ||
                caseData.status === 'INSTALLMENT_ACTIVE' ||
                caseData.status === 'PENDING_PROSECUTION_APPROVAL') &&
                caseData.remainingFine > 0 && (
                  <div className="mt-5 flex flex-col items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 sm:flex-row">
                    <QrCodeImage
                      value={caseData.promptPayPayload}
                      size={110}
                      alt="QR ชำระค่าปรับเป็นพินัย"
                    />
                    <div className="text-xs text-slate-700">
                      <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-900">
                        <CreditCard className="h-4 w-4" />
                        QR Code สำหรับชำระค่าปรับเป็นพินัย (PromptPay)
                      </div>
                      <p className="mt-1">
                        จำนวนเงินที่ต้องชำระ:{' '}
                        <strong>{formatCurrency(caseData.remainingFine)}</strong>{' '}
                        (ครบกำหนดชำระ {formatThaiDate(caseData.paymentDueAt)})
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        รหัสอ้างอิง: {caseData.caseNumber} • ไม่มีประวัติอาชญากรรมตาม พ.ร.บ. ปรับเป็นพินัย พ.ศ. 2565
                      </p>
                    </div>
                  </div>
                )}
            </section>

            {/* Online Explanation Form + Citizen Evidence Upload */}
            {(caseData.status === 'NOTICE_ISSUED' ||
              caseData.status === 'EXPLANATION_RECEIVED') && (
              <section className="rounded-2xl border border-violet-200 bg-white p-6 shadow-xs">
                <h2 className="flex items-center gap-2 text-base font-bold text-violet-900">
                  <MessageSquareText className="h-5 w-5" />
                  {caseData.status === 'NOTICE_ISSUED'
                    ? `ยื่นคำชี้แจงข้อกล่าวหาออนไลน์ (ภายใน ${formatThaiDate(caseData.explanationDueAt)})`
                    : 'คำชี้แจงและหลักฐานประกอบที่ยื่นไว้'}
                </h2>

                {caseData.status === 'NOTICE_ISSUED' ? (
                  <form
                    onSubmit={handleSubmitExplanation}
                    className="mt-4 space-y-3"
                  >
                    <textarea
                      rows={4}
                      required
                      value={explanationText}
                      onChange={(e) => setExplanationText(e.target.value)}
                      placeholder="ระบุข้อเท็จจริง คำชี้แจง หรือเหตุจำเป็นประกอบการพิจารณาของเจ้าหน้าที่..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-lg bg-violet-700 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-60"
                    >
                      {submitting ? 'กำลังส่งคำชี้แจง...' : 'ส่งคำชี้แจงออนไลน์'}
                    </button>
                  </form>
                ) : (
                  <div className="mt-3 rounded-lg bg-violet-50 p-3 text-sm text-violet-950">
                    {caseData.explanationText}
                  </div>
                )}

                {/* Citizen Proof Photo Upload (up to 3) */}
                <div className="mt-5 border-t border-violet-100 pt-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-violet-900">
                    <Camera className="h-4 w-4" />
                    แนบรูปภาพหลักฐานประกอบคำชี้แจง (สูงสุด 3 รูป • แนบแล้ว{' '}
                    {caseData.citizenEvidences?.length ?? 0}/3 รูป)
                  </div>

                  {(caseData.citizenEvidences?.length ?? 0) > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-slate-600">
                      {caseData.citizenEvidences?.map((ev, idx) => (
                        <li
                          key={ev.id}
                          className="flex items-center justify-between rounded bg-slate-50 px-3 py-1.5"
                        >
                          <span>
                            รูปที่ {idx + 1}: {ev.caption || 'หลักฐานประกอบคำชี้แจง'}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {formatThaiDateTime(ev.uploadedAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {(caseData.citizenEvidences?.length ?? 0) < 3 && (
                    <form
                      onSubmit={handleUploadCitizenProof}
                      className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3"
                    >
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={handleProofFileChange}
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={proofCaption}
                        onChange={(e) => setProofCaption(e.target.value)}
                        placeholder="คำอธิบายหลักฐาน (ถ้ามี)"
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={submitting || proofFiles.length === 0}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        อัปโหลดหลักฐาน ({proofFiles.length})
                      </button>
                    </form>
                  )}
                </div>
              </section>
            )}

            {/* Installment Request Form & Schedule */}
            {(caseData.status === 'ORDER_ISSUED' ||
              (caseData.installments?.length ?? 0) > 0) && (
              <section className="rounded-2xl border border-amber-200 bg-white p-6 shadow-xs">
                <h2 className="flex items-center gap-2 text-base font-bold text-amber-900">
                  <CalendarClock className="h-5 w-5" />
                  การผ่อนชำระค่าปรับเป็นพินัย
                </h2>

                {caseData.installmentRequestStatus === 'PENDING' && (
                  <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                    <strong>อยู่ระหว่างรอหัวหน้างานจราจรพิจารณา:</strong>{' '}
                    {caseData.installmentRequestNote}
                  </div>
                )}

                {caseData.installmentRequestStatus === 'REJECTED' && (
                  <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">
                    <strong>คำร้องก่อนหน้าไม่ได้รับอนุมัติ:</strong>{' '}
                    {caseData.installmentDecisionNote || '-'}
                  </div>
                )}

                {caseData.status === 'ORDER_ISSUED' &&
                  caseData.installmentRequestStatus !== 'PENDING' &&
                  caseData.installmentRequestStatus !== 'APPROVED' && (
                    <form
                      onSubmit={handleRequestInstallment}
                      className="mt-4 space-y-3"
                    >
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          จำนวนงวดที่ขอผ่อนชำระ (2–6 เดือน)
                        </label>
                        <select
                          value={requestedMonths}
                          onChange={(e) =>
                            setRequestedMonths(Number(e.target.value))
                          }
                          className="mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        >
                          {[2, 3, 4, 5, 6].map((m) => (
                            <option key={m} value={m}>
                              ผ่อนชำระ {m} งวด (เดือนละประมาณ{' '}
                              {formatCurrency(caseData.remainingFine / m)})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          เหตุผลความจำเป็น *
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={installmentReason}
                          onChange={(e) => setInstallmentReason(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-lg bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                      >
                        ยื่นคำร้องขอผ่อนชำระ
                      </button>
                    </form>
                  )}

                {(caseData.installments?.length ?? 0) > 0 && (
                  <div className="mt-4 overflow-x-auto">
                    <div className="mb-2 text-xs font-semibold text-emerald-800">
                      แผนผ่อนชำระที่ได้รับอนุมัติ (
                      {caseData.installmentDecisionNote || 'รายเดือน'})
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-3">งวดที่</th>
                          <th className="py-2 pr-3">กำหนดชำระ</th>
                          <th className="py-2 pr-3">ยอดชำระ</th>
                          <th className="py-2">สถานะ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {caseData.installments?.map((row) => (
                          <tr key={row.id}>
                            <td className="py-2 pr-3 font-semibold">
                              งวดที่ {row.installmentNo}/
                              {caseData.installments?.length}
                            </td>
                            <td className="py-2 pr-3">
                              {formatThaiDate(row.dueDate)}
                            </td>
                            <td className="py-2 pr-3 font-semibold">
                              {formatCurrency(row.amount)}
                            </td>
                            <td className="py-2">
                              {row.status === 'PAID' ? (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                                  ชำระแล้ว
                                </span>
                              ) : (
                                <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                                  รอชำระ
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* Payment History & e-Receipt */}
            {caseData.payments.length > 0 && (
              <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs">
                <h2 className="flex items-center gap-2 text-base font-bold text-emerald-900">
                  <Receipt className="h-5 w-5" />
                  ประวัติการชำระและใบเสร็จรับเงินอิเล็กทรอนิกส์ (
                  {caseData.payments.length})
                </h2>
                <div className="mt-3 divide-y divide-slate-100">
                  {caseData.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">
                          เลขใบเสร็จ {p.referenceNo} •{' '}
                          <span className="text-emerald-700">
                            {formatCurrency(p.amount)}
                          </span>
                        </div>
                        <div className="text-slate-500">
                          ชำระเมื่อ {formatThaiDateTime(p.paidAt)}
                          {p.receiptVerificationCode && (
                            <span className="ml-2 font-mono text-emerald-700">
                              ({p.receiptVerificationCode})
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewReceipt({
                              referenceNo: p.referenceNo,
                              receiptVerificationCode:
                                p.receiptVerificationCode,
                              paymentType: p.paymentType,
                              installmentNo: p.installmentNo,
                              totalInstallments: p.totalInstallments,
                              amount: p.amount,
                              paidAt: p.paidAt,
                              recordedByName: p.recordedBy
                                ? `${p.recordedBy.rank} ${p.recordedBy.fullName}`
                                : 'เจ้าหน้าที่การเงิน',
                              caseNumber: caseData.caseNumber,
                              stationName: caseData.station.name,
                              province: caseData.station.province,
                              accusedName: caseData.accused?.fullName || '-',
                              accusedNationalIdMasked:
                                caseData.accused?.nationalIdMasked || '-',
                              licensePlate: caseData.licensePlate,
                              offenseTitle: caseData.offenseTitle,
                              fineAmount: caseData.fineAmount,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-police-700 px-3 py-1.5 font-semibold text-police-900 hover:bg-sky-50"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          ดู / พิมพ์ใบเสร็จ
                        </button>
                        {p.receiptVerificationCode && (
                          <Link
                            to={`/verify/${p.receiptVerificationCode}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            ตรวจ QR
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Issued Documents */}
            {caseData.documents.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="flex items-center gap-2 text-base font-bold text-police-900">
                  <FileText className="h-5 w-5" />
                  เอกสารทางกฎหมายในสำนวน ({caseData.documents.length})
                </h2>
                <div className="mt-3 divide-y divide-slate-100">
                  {caseData.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">
                          {DOCUMENT_TYPE_LABELS[doc.docType]} (v{doc.version})
                        </div>
                        <div className="text-slate-500">
                          เลขที่ {doc.docNumber} • ออกเมื่อ{' '}
                          {formatThaiDate(doc.issuedAt)}
                        </div>
                      </div>
                      {doc.verificationCode && (
                        <Link
                          to={`/verify/${doc.verificationCode}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          ตรวจสอบความแท้จริง
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <ReceiptPreviewModal
        receipt={previewReceipt}
        onClose={() => setPreviewReceipt(null)}
      />
    </div>
  );
}
