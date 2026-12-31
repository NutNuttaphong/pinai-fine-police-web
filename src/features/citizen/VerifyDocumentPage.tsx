import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Search, XCircle } from 'lucide-react';
import { VerifiedDocumentResponse } from '../../shared/types/domain';
import { DOCUMENT_TYPE_LABELS } from '../../shared/constants/domain';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { RtpThemeBackdrop } from '../../shared/components/RtpThemeBackdrop';
import { RtpEmblem } from '../../shared/components/RtpEmblem';
import { formatCurrency, formatThaiDateTime } from '../../shared/utils/format';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export function VerifyDocumentPage() {
  const { code } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const [inputCode, setInputCode] = useState(code || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifiedDocumentResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) {
      setInputCode('');
      setResult(null);
      setError(null);
      setLoading(false);
      return;
    }
    setInputCode(code);
    setLoading(true);
    setError(null);
    setResult(null);

    fetch(`${API_BASE}/citizen/verify-document/${encodeURIComponent(code)}`)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) {
          throw new Error(body.message || 'ไม่พบรหัสยืนยันเอกสาร');
        }
        setResult(body);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'ตรวจสอบไม่สำเร็จ');
      })
      .finally(() => setLoading(false));
  }, [code]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputCode.trim()) return;
    navigate(`/verify/${encodeURIComponent(inputCode.trim().toUpperCase())}`);
  };

  return (
    <div className="relative min-h-screen overflow-x-clip px-4 py-10">
      <RtpThemeBackdrop />
      <div className="mx-auto max-w-xl space-y-6">
        <div className="rtp-card-shadow rounded-[5px] border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-2 shrink-0 bg-police-900" />
            <div className="flex-1">
              <h1 className="text-xl font-bold text-black">
                ตรวจสอบความถูกต้องของเอกสารพินัยจราจร
              </h1>
              <p className="mt-0.5 text-xs text-slate-600">
                สแกน QR Code หรือกรอกรหัสยืนยันบนเอกสาร พหน.1 / พหน.2-1 หรือใบเสร็จรับเงิน (RCP-...)
              </p>
            </div>
            <RtpEmblem className="hidden h-14 w-14 shrink-0 sm:block" variant="silver" />
          </div>

          <form onSubmit={handleSubmit} className="mt-5 flex gap-2">
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              placeholder="กรอกรหัส เช่น PFP-2569-0001-SEED"
              className="flex-1 rounded-[5px] border border-[#cfcfcf] px-3 py-2 font-mono text-sm text-police-950 focus:border-police-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-[5px] bg-police-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-police-950"
            >
              <Search className="h-4 w-4" />
              ตรวจสอบ
            </button>
          </form>
        </div>

        {loading && (
          <div className="rounded-xl bg-white p-8 text-center text-sm text-slate-500">
            กำลังตรวจสอบลายเซ็นและรหัสเอกสารในฐานข้อมูลกลาง...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
            <XCircle className="mx-auto h-10 w-10 text-rose-600" />
            <div className="mt-2 font-bold text-rose-900">
              ไม่พบเอกสารนี้ในระบบ
            </div>
            <p className="mt-1 text-xs text-rose-700">{error}</p>
          </div>
        )}

        {result && (
          <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <CheckCircle2 className="h-9 w-9 text-emerald-600" />
              <div>
                <div className="text-base font-bold text-emerald-800">
                  {result.docType === 'PAYMENT_RECEIPT'
                    ? 'ใบเสร็จรับเงินอิเล็กทรอนิกส์ฉบับจริง — ยืนยันโดยระบบ Pinai Fine Police'
                    : 'เอกสารราชการฉบับจริง — ยืนยันโดยระบบ Pinai Fine Police'}
                </div>
                <div className="font-mono text-xs text-slate-500">
                  รหัสยืนยัน: {result.verificationCode}
                </div>
              </div>
            </div>

            {result.hasNewerVersion && result.latestVersion && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <strong>หมายเหตุ:</strong> เอกสารฉบับนี้เป็นฉบับที่ {result.version} — ปัจจุบันมีการออกเอกสารฉบับปรับปรุงล่าสุดคือ{' '}
                <strong>ฉบับที่ {result.latestVersion}</strong> แล้ว
              </div>
            )}

            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">ประเภทเอกสาร</dt>
                <dd className="font-semibold text-police-900">
                  {DOCUMENT_TYPE_LABELS[result.docType]}
                  {result.docType === 'PAYMENT_RECEIPT'
                    ? result.paymentType === 'INSTALLMENT'
                      ? ` (งวดที่ ${result.installmentNo ?? 1}/${result.totalInstallments ?? 1})`
                      : ' (ชำระเต็มจำนวน)'
                    : ` (ฉบับที่ ${result.version})`}
                </dd>
              </div>
              {result.docType === 'PAYMENT_RECEIPT' &&
                result.paidAmount !== undefined && (
                  <div>
                    <dt className="text-xs text-slate-500">
                      ยอดเงินที่รับชำระตามใบเสร็จนี้
                    </dt>
                    <dd className="font-bold text-emerald-700">
                      {formatCurrency(result.paidAmount)}
                    </dd>
                  </div>
                )}
              <div>
                <dt className="text-xs text-slate-500">เลขที่เอกสาร</dt>
                <dd className="font-mono text-xs font-semibold">
                  {result.docNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">เลขที่สำนวนพินัย</dt>
                <dd className="font-semibold">{result.caseNumber}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">สถานะปัจจุบัน</dt>
                <dd className="mt-0.5">
                  <StatusBadge status={result.caseStatus} compact />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">หน่วยงานที่ออกเอกสาร</dt>
                <dd>
                  {result.stationName} ({result.province})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">ผู้ออกเอกสาร</dt>
                <dd>{result.issuedBy}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">ทะเบียนรถ / ค่าปรับ</dt>
                <dd>
                  {result.licensePlate} • {formatCurrency(result.fineAmount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">วันเวลาที่ออกเอกสาร</dt>
                <dd>{formatThaiDateTime(result.issuedAt)}</dd>
              </div>
            </dl>
          </div>
        )}

        <div className="flex justify-center gap-4 text-xs text-police-700">
          <Link to="/citizen" className="hover:underline">
            ← ไปหน้าตรวจสอบสำหรับประชาชน
          </Link>
          <Link to="/login" className="hover:underline">
            เข้าสู่ระบบเจ้าหน้าที่
          </Link>
        </div>
      </div>
    </div>
  );
}
