import { Link } from 'react-router-dom';
import { Printer, ShieldCheck } from 'lucide-react';
import { Modal } from '../../shared/components/Modal';
import { QrCodeImage } from '../../shared/components/QrCodeImage';
import { formatCurrency, formatThaiDateTime } from '../../shared/utils/format';

export interface ReceiptPreviewData {
  referenceNo: string;
  receiptVerificationCode?: string | null;
  paymentType: string;
  installmentNo?: number;
  totalInstallments?: number;
  amount: number;
  paidAt: string;
  recordedByName: string;
  caseNumber: string;
  stationName: string;
  province: string;
  accusedName: string;
  accusedNationalIdMasked: string;
  licensePlate: string;
  offenseTitle: string;
  fineAmount: number;
}

interface ReceiptPreviewModalProps {
  receipt: ReceiptPreviewData | null;
  onClose: () => void;
}

export function ReceiptPreviewModal({
  receipt,
  onClose,
}: ReceiptPreviewModalProps) {
  if (!receipt) return null;

  const verifyUrl = receipt.receiptVerificationCode
    ? `${window.location.origin}/verify/${receipt.receiptVerificationCode}`
    : `${window.location.origin}/verify`;

  const isInstallment = receipt.paymentType === 'INSTALLMENT';

  return (
    <Modal
      open={Boolean(receipt)}
      onClose={onClose}
      title="ใบเสร็จรับเงินค่าปรับเป็นพินัยอิเล็กทรอนิกส์ (e-Receipt)"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          <span className="flex items-center gap-1.5 font-medium">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            ใบเสร็จรับเงินฉบับอิเล็กทรอนิกส์มีรหัสยืนยัน QR ตรวจสอบความแท้จริงได้
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-police-900 px-3 py-1.5 font-semibold text-white hover:bg-police-800"
          >
            <Printer className="h-3.5 w-3.5" />
            พิมพ์ / บันทึก PDF
          </button>
        </div>

        <div className="print-only-sheet font-official rounded-xl border border-slate-300 bg-white p-6 text-sm text-slate-900">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-start">
            <div>
              <div className="text-xs font-semibold tracking-wide text-police-700">
                สำนักงานตำรวจแห่งชาติ • {receipt.stationName} ({receipt.province})
              </div>
              <h3 className="mt-1 text-lg font-bold text-police-950">
                ใบเสร็จรับเงินค่าปรับเป็นพินัย
              </h3>
              <div className="text-xs text-slate-500">
                ตาม พ.ร.บ. ว่าด้วยการปรับเป็นพินัย พ.ศ. 2565 (ไม่มีประวัติอาชญากรรม)
              </div>
            </div>
            <div className="text-left text-xs sm:text-right">
              <div className="text-slate-500">เลขที่ใบเสร็จ</div>
              <div className="font-mono text-sm font-bold text-police-900">
                {receipt.referenceNo}
              </div>
              <div className="mt-1 text-slate-500">
                วันที่รับชำระ: {formatThaiDateTime(receipt.paidAt)}
              </div>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">ได้รับเงินจาก</dt>
              <dd className="font-semibold text-slate-900">
                {receipt.accusedName}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">เลขประจำตัวประชาชน (PDPA)</dt>
              <dd className="font-mono font-medium text-slate-800">
                {receipt.accusedNationalIdMasked}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">เลขที่สำนวนพินัย</dt>
              <dd className="font-semibold">{receipt.caseNumber}</dd>
            </div>
            <div>
              <dt className="text-slate-500">ทะเบียนรถ</dt>
              <dd className="font-semibold">{receipt.licensePlate}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">รายการความผิดทางพินัย</dt>
              <dd className="font-medium text-slate-800">
                {receipt.offenseTitle}
              </dd>
            </div>
          </dl>

          <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">รายการรับชำระ</th>
                  <th className="px-3 py-2 text-right">จำนวนเงิน</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-slate-200">
                  <td className="px-3 py-3">
                    {isInstallment
                      ? `ค่าปรับเป็นพินัย (ผ่อนชำระงวดที่ ${receipt.installmentNo ?? 1}/${receipt.totalInstallments ?? 1})`
                      : 'ค่าปรับเป็นพินัย (ชำระเต็มจำนวน)'}
                  </td>
                  <td className="px-3 py-3 text-right text-base font-bold text-emerald-700">
                    {formatCurrency(receipt.amount)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <QrCodeImage
                value={verifyUrl}
                size={84}
                alt="QR ตรวจสอบใบเสร็จรับเงิน"
              />
              <div className="text-[11px] text-slate-600">
                <div className="font-semibold text-police-900">
                  รหัสยืนยันใบเสร็จ (e-Receipt QR)
                </div>
                <div className="font-mono text-xs font-bold text-emerald-700">
                  {receipt.receiptVerificationCode || '-'}
                </div>
                {receipt.receiptVerificationCode && (
                  <Link
                    to={`/verify/${receipt.receiptVerificationCode}`}
                    target="_blank"
                    className="no-print text-police-700 underline hover:text-police-900"
                  >
                    เปิดหน้าตรวจสอบใบเสร็จ →
                  </Link>
                )}
              </div>
            </div>

            <div className="text-left text-xs sm:text-right">
              <div className="text-slate-500">ผู้รับเงิน / เจ้าหน้าที่การเงิน</div>
              <div className="mt-2 font-semibold text-police-900">
                ({receipt.recordedByName})
              </div>
              <div className="text-[11px] text-slate-500">
                {receipt.stationName}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
