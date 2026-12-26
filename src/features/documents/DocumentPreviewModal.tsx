import { Printer } from 'lucide-react';
import { Modal } from '../../shared/components/Modal';
import { CaseDocument, FineCaseDetail } from '../../shared/types/domain';
import { DOCUMENT_TYPE_LABELS } from '../../shared/constants/domain';
import {
  formatCurrency,
  formatThaiDateTime,
} from '../../shared/utils/format';
import { AuthenticatedEvidenceImage } from '../cases/AuthenticatedEvidenceImage';
import { QrCodeImage } from '../../shared/components/QrCodeImage';

interface DocumentPreviewModalProps {
  open: boolean;
  onClose: () => void;
  fineCase: FineCaseDetail;
  doc: CaseDocument | null;
}

function formatOfficialThaiDate(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const day = d.getDate();
  const month = d.toLocaleDateString('th-TH', { month: 'long' });
  const thaiYear = d.getFullYear() + 543;
  return `${day} ${month} พ.ศ. ${thaiYear}`;
}

function formatOfficialThaiTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}.${mm} น.`;
}

function formatOfficialProvince(province: string): string {
  const trimmed = province.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('จังหวัด') ||
    trimmed.includes('กรุงเทพ') ||
    trimmed.startsWith('กทม')
  ) {
    return trimmed;
  }
  return `จังหวัด${trimmed}`;
}

function OfficialGarudaEmblem() {
  return (
    <img
      src="/garuda-th.jpg"
      alt="ตราครุฑพ่าห์"
      className="mx-auto h-20 w-20 object-contain mix-blend-multiply select-none print:h-[2.6cm] print:w-[2.6cm]"
    />
  );
}

interface DocumentPayloadSnapshot {
  offenseCode?: string;
  offenseTitle?: string;
  offenseLawSection?: string;
  licensePlate?: string;
  vehicleType?: string;
  location?: string;
  incidentAt?: string;
  fineAmount?: number;
  explanationDueAt?: string | null;
  paymentDueAt?: string | null;
  prosecutorRefNo?: string | null;
  prosecutorNotes?: string | null;
  referredAt?: string | null;
  note?: string | null;
}

function parseDocumentPayload(payloadJson: string | null | undefined): DocumentPayloadSnapshot {
  if (!payloadJson) return {};
  try {
    const parsed = JSON.parse(payloadJson) as unknown;
    return parsed && typeof parsed === 'object'
      ? (parsed as DocumentPayloadSnapshot)
      : {};
  } catch {
    return {};
  }
}

export function DocumentPreviewModal({
  open,
  onClose,
  fineCase,
  doc,
}: DocumentPreviewModalProps) {
  if (!doc) return null;

  const payload = parseDocumentPayload(doc.payloadJson);
  const snapOffenseCode = payload.offenseCode || fineCase.offenseCode;
  const snapOffenseTitle = payload.offenseTitle || fineCase.offenseTitle;
  const snapOffenseLawSection =
    payload.offenseLawSection || fineCase.offenseLawSection;
  const snapLicensePlate = payload.licensePlate || fineCase.licensePlate;
  const snapVehicleType = payload.vehicleType || fineCase.vehicleType;
  const snapLocation = payload.location || fineCase.location;
  const snapIncidentAt = payload.incidentAt || fineCase.incidentAt;
  const snapFineAmount =
    typeof payload.fineAmount === 'number'
      ? payload.fineAmount
      : fineCase.fineAmount;
  const snapExplanationDueAt =
    payload.explanationDueAt ?? fineCase.explanationDueAt;
  const snapPaymentDueAt = payload.paymentDueAt ?? fineCase.paymentDueAt;
  const snapProsecutorRefNo =
    payload.prosecutorRefNo ?? fineCase.prosecutorRefNo;
  const snapProsecutorNotes =
    payload.prosecutorNotes ?? fineCase.prosecutorNotes;
  const snapReferredAt =
    payload.referredAt ?? fineCase.referredAt ?? doc.issuedAt;

  const isPhn1 = doc.docType === 'PHN_1';
  const isPhn21 = doc.docType === 'PHN_2_1';
  const isProsecutionSummary = doc.docType === 'PROSECUTION_SUMMARY';
  const formCode = isPhn1
    ? 'แบบ พหน.๑ (พหน.1)'
    : isPhn21
      ? 'แบบ พหน.๒-๑ (พหน.2-1)'
      : isProsecutionSummary
        ? 'แบบ พหน.๓ (นำส่งอัยการ ม.23)'
        : 'เอกสารประกอบสำนวนพินัย';
  const docSubject = isPhn1
    ? 'แจ้งข้อกล่าวหาการกระทำความผิดทางพินัย เพื่อให้โอกาสชี้แจงข้อเท็จจริงและแสดงพยานหลักฐาน'
    : isPhn21
      ? 'แจ้งคำสั่งให้ชำระค่าปรับเป็นพินัย ตามพระราชบัญญัติว่าด้วยการปรับเป็นพินัย พ.ศ. ๒๕๖๕'
      : isProsecutionSummary
        ? 'ขอส่งสำนวนการปรับเป็นพินัยเพื่อพิจารณาดำเนินคดีฟ้องศาล ตามมาตรา ๒๓ แห่ง พ.ร.บ. ว่าด้วยการปรับเป็นพินัย พ.ศ. ๒๕๖๕'
        : DOCUMENT_TYPE_LABELS[doc.docType];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`ตัวอย่างเอกสารราชการ: ${DOCUMENT_TYPE_LABELS[doc.docType]}`}
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
          <div>
            <span className="font-semibold text-police-900">
              เลขที่เอกสาร: {doc.docNumber}
            </span>
            <span className="ml-2 text-slate-500">
              (รูปแบบหนังสือราชการ มาตรฐาน A4)
            </span>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-police-900 px-3.5 py-1.5 font-semibold text-white hover:bg-police-800"
          >
            <Printer className="h-3.5 w-3.5" />
            พิมพ์เอกสาร A4 / บันทึก PDF
          </button>
        </div>

        {/* Official Thai Government A4 Document Sheet (Saraban Standard) */}
        <div className="print-only-sheet font-official mx-auto max-w-[210mm] border border-slate-400 bg-white px-8 py-8 text-[15px] leading-[1.6] text-black shadow-sm sm:px-12 sm:py-10 print:text-[13.5px] print:leading-[1.5]">
          {/* Top-right official form code box */}
          <div className="flex justify-end">
            <div className="border border-black px-2.5 py-0.5 text-right text-[12px] leading-tight">
              <div className="font-bold">{formCode}</div>
              <div>ฉบับที่ {doc.version}</div>
            </div>
          </div>

          {/* Official Thai Royal Garuda Emblem */}
          <div className="-mt-6 text-center">
            <OfficialGarudaEmblem />
            <div className="mt-1 text-[16px] font-bold tracking-wide print:text-[15px]">
              สำนักงานตำรวจแห่งชาติ
            </div>
            <div className="text-[18px] font-bold print:text-[16.5px]">
              {DOCUMENT_TYPE_LABELS[doc.docType]}
            </div>
            <div className="text-[13.5px] print:text-[12.5px]">
              ตามพระราชบัญญัติว่าด้วยการปรับเป็นพินัย พ.ศ. ๒๕๖๕
            </div>
          </div>

          {/* Saraban Header Row: Document No. (Left) & Issuing Office (Right) */}
          <div className="mt-4 grid grid-cols-2 gap-2 text-[14.5px] print:mt-3 print:text-[13.5px]">
            <div>
              <div>
                <span className="font-bold">ที่</span> ตช/{doc.docNumber}
              </div>
              <div>
                <span className="font-bold">เลขที่สำนวนพินัย</span>{' '}
                {fineCase.caseNumber}
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold">{fineCase.station.name}</div>
              <div>{formatOfficialProvince(fineCase.station.province)}</div>
            </div>
          </div>

          {/* Saraban Centered-Right Official Date */}
          <div className="mt-2 text-center text-[14.5px] print:text-[13.5px]">
            <span className="inline-block sm:ml-20 print:ml-20">
              {formatOfficialThaiDate(doc.issuedAt)}
            </span>
          </div>

          {/* Saraban Subject / To / Reference / Enclosure */}
          <div className="mt-3.5 space-y-1 text-[14.5px] print:mt-3 print:text-[13.5px]">
            <div className="grid grid-cols-[100px_1fr] gap-2">
              <span className="font-bold">เรื่อง</span>
              <span className="font-bold">{docSubject}</span>
            </div>
            <div className="grid grid-cols-[100px_1fr] gap-2">
              <span className="font-bold">เรียน</span>
              {isProsecutionSummary ? (
                <span className="font-bold">
                  พนักงานอัยการผู้มีอำนาจดำเนินคดี
                </span>
              ) : (
                <span>
                  {fineCase.accused?.fullName || '-'}{' '}
                  <span className="text-[13.5px] print:text-[12.5px]">
                    (เลขประจำตัวประชาชน{' '}
                    <span className="font-mono text-[12.5px] print:text-[11.5px]">
                      {fineCase.accused?.nationalIdMasked || '-'}
                    </span>
                    )
                  </span>
                </span>
              )}
            </div>
            {!isProsecutionSummary && (
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <span className="font-bold">ที่อยู่</span>
                <span>{fineCase.accused?.address || '-'}</span>
              </div>
            )}
            {isProsecutionSummary && snapProsecutorRefNo && (
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <span className="font-bold">เลขนำส่ง</span>
                <span className="font-mono font-bold">
                  {snapProsecutorRefNo}
                </span>
              </div>
            )}
            {fineCase.ptmTicketNo && (
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <span className="font-bold">อ้างถึง</span>
                <span>ใบสั่งเจ้าพนักงานจราจร เลขที่ {fineCase.ptmTicketNo}</span>
              </div>
            )}
            {fineCase.evidences.length > 0 && (
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <span className="font-bold">สิ่งที่ส่งมาด้วย</span>
                <span>
                  ภาพถ่ายพยานหลักฐานประกอบการกระทำความผิด จำนวน{' '}
                  {fineCase.evidences.length} ภาพ
                </span>
              </div>
            )}
          </div>

          <div className="my-3 border-t border-black print:my-2.5" />

          {/* Formal Legal Paragraphs */}
          <div className="space-y-2.5 text-justify text-[14.5px] print:space-y-2 print:text-[13.5px]">
            <p className="indent-10">
              ด้วยเมื่อวันที่ {formatOfficialThaiDate(snapIncidentAt)} เวลา{' '}
              {formatOfficialThaiTime(snapIncidentAt)} ณ บริเวณ{' '}
              {snapLocation} เจ้าพนักงานจราจรได้ตรวจพบ
              {snapVehicleType || 'ยานพาหนะ'} หมายเลขทะเบียน{' '}
              <span className="font-bold">{snapLicensePlate}</span>{' '}
              กระทำความผิดทางพินัยฐาน{' '}
              <span className="font-bold">{snapOffenseTitle}</span>{' '}
              อันเป็นความผิดตาม{' '}
              <span className="font-bold">{snapOffenseLawSection}</span>
              {fineCase.evidences.length > 0 && (
                <>
                  {' '}
                  ปรากฏรายละเอียดตามภาพถ่ายพยานหลักฐานประกอบสำนวนจำนวน{' '}
                  <span className="font-bold">
                    {fineCase.evidences.length} ภาพ
                  </span>{' '}
                  ท้ายหนังสือฉบับนี้
                </>
              )}
            </p>

            {/* Formal Monochrome Fact Summary Table */}
            <table className="my-2.5 w-full break-inside-avoid border-collapse border border-black text-[13.5px] print:my-2 print:text-[12.5px]">
              <tbody>
                {isProsecutionSummary && (
                  <tr>
                    <td className="w-[34%] border border-black bg-slate-100/70 px-2.5 py-1 font-bold">
                      ผู้ถูกกล่าวหา
                    </td>
                    <td className="border border-black px-2.5 py-1">
                      <span className="font-bold">
                        {fineCase.accused?.fullName || '-'}
                      </span>{' '}
                      (เลขประจำตัวประชาชน{' '}
                      <span className="font-mono">
                        {fineCase.accused?.nationalIdMasked || '-'}
                      </span>
                      )
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="w-[34%] border border-black bg-slate-100/70 px-2.5 py-1 font-bold">
                    วัน เวลา และสถานที่เกิดเหตุ
                  </td>
                  <td className="border border-black px-2.5 py-1">
                    {formatOfficialThaiDate(snapIncidentAt)} เวลา{' '}
                    {formatOfficialThaiTime(snapIncidentAt)} ณ {snapLocation}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black bg-slate-100/70 px-2.5 py-1 font-bold">
                    ยานพาหนะ / หมายเลขทะเบียน
                  </td>
                  <td className="border border-black px-2.5 py-1">
                    {snapVehicleType || 'รถยนต์ส่วนบุคคล'} ทะเบียน{' '}
                    <span className="font-bold">{snapLicensePlate}</span>
                  </td>
                </tr>
                <tr>
                  <td className="border border-black bg-slate-100/70 px-2.5 py-1 font-bold">
                    ข้อกล่าวหาและบทมาตรา
                  </td>
                  <td className="border border-black px-2.5 py-1">
                    [{snapOffenseCode}] {snapOffenseTitle} (
                    {snapOffenseLawSection})
                  </td>
                </tr>
                {isPhn1 && (
                  <tr>
                    <td className="border border-black bg-slate-100/70 px-2.5 py-1 font-bold">
                      กำหนดระยะเวลาชี้แจง
                    </td>
                    <td className="border border-black px-2.5 py-1 font-bold">
                      ภายในวันที่ {formatOfficialThaiDate(snapExplanationDueAt)}{' '}
                      (ไม่น้อยกว่า ๓๐ วันนับแต่วันที่ได้รับหนังสือนี้)
                    </td>
                  </tr>
                )}
                {isPhn21 && (
                  <>
                    <tr>
                      <td className="border border-black bg-slate-100/70 px-2.5 py-1 font-bold">
                        จำนวนค่าปรับเป็นพินัย
                      </td>
                      <td className="border border-black px-2.5 py-1 font-bold">
                        {formatCurrency(snapFineAmount)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black bg-slate-100/70 px-2.5 py-1 font-bold">
                        กำหนดชำระค่าปรับภายในวันที่
                      </td>
                      <td className="border border-black px-2.5 py-1 font-bold">
                        {formatOfficialThaiDate(snapPaymentDueAt)}
                      </td>
                    </tr>
                  </>
                )}
                {isProsecutionSummary && (
                  <>
                    <tr>
                      <td className="border border-black bg-slate-100/70 px-2.5 py-1 font-bold">
                        เลขหนังสือนำส่งอัยการ
                      </td>
                      <td className="border border-black px-2.5 py-1 font-mono font-bold">
                        {snapProsecutorRefNo || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black bg-slate-100/70 px-2.5 py-1 font-bold">
                        วันที่นำส่งสำนวน
                      </td>
                      <td className="border border-black px-2.5 py-1 font-bold">
                        {formatOfficialThaiDate(snapReferredAt)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black bg-slate-100/70 px-2.5 py-1 font-bold">
                        จำนวนค่าปรับตามคำสั่ง พหน.2-1
                      </td>
                      <td className="border border-black px-2.5 py-1 font-bold">
                        {formatCurrency(snapFineAmount)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black bg-slate-100/70 px-2.5 py-1 font-bold">
                        สรุปความเห็นและเหตุผลการส่งฟ้อง
                      </td>
                      <td className="border border-black px-2.5 py-1">
                        {snapProsecutorNotes || '-'}
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>

            {isPhn1 && (
              <p className="indent-10">
                อาศัยอำนาจตามความในมาตรา ๑๘ แห่งพระราชบัญญัติว่าด้วยการปรับเป็นพินัย
                พ.ศ. ๒๕๖๕ จึงแจ้งข้อกล่าวหามายังท่านเพื่อให้โอกาสชี้แจงข้อเท็จจริง
                แก้ข้อกล่าวหา และส่งพยานหลักฐานต่อเจ้าหน้าที่ของรัฐ ณ{' '}
                {fineCase.station.name} หรือผ่านระบบอิเล็กทรอนิกส์ ภายในวันที่{' '}
                <span className="font-bold">
                  {formatOfficialThaiDate(snapExplanationDueAt)}
                </span>{' '}
                หากพ้นกำหนดเวลาดังกล่าว เจ้าหน้าที่ของรัฐจะพิจารณาดำเนินการออกคำสั่งปรับเป็นพินัยต่อไปตามกฎหมาย
              </p>
            )}

            {isPhn21 && (
              <p className="indent-10">
                พนักงานเจ้าหน้าที่ผู้มีอำนาจปรับเป็นพินัยได้พิจารณาข้อเท็จจริงและพยานหลักฐานครบถ้วนแล้ว
                อาศัยอำนาจตามความในมาตรา ๒๒ แห่งพระราชบัญญัติว่าด้วยการปรับเป็นพินัย
                พ.ศ. ๒๕๖๕ จึงมีคำสั่งให้ท่านชำระค่าปรับเป็นพินัยเป็นจำนวนเงิน{' '}
                <span className="font-bold">
                  {formatCurrency(snapFineAmount)}
                </span>{' '}
                ภายในวันที่{' '}
                <span className="font-bold">
                  {formatOfficialThaiDate(snapPaymentDueAt)}
                </span>{' '}
                ทั้งนี้ การชำระค่าปรับเป็นพินัยไม่ถือเป็นโทษทางอาญาและไม่มีการบันทึกประวัติอาชญากรรม
                หากท่านไม่เห็นด้วยหรือไม่ชำระค่าปรับภายในกำหนด เจ้าหน้าที่จะสรุปสำนวนส่งพนักงานอัยการเพื่อฟ้องคดีต่อศาลตามมาตรา ๒๓ ต่อไป
              </p>
            )}

            {isProsecutionSummary && (
              <p className="indent-10">
                เนื่องจากผู้ถูกกล่าวหาไม่ชำระค่าปรับเป็นพินัยภายในระยะเวลาที่กำหนดตามคำสั่งปรับเป็นพินัย
                (พหน.๒-๑) และสำนวนดังกล่าวได้ผ่านการตรวจสอบและอนุมัติตามลำดับชั้นของ{' '}
                {fineCase.station.name} ครบถ้วนแล้ว อาศัยอำนาจตามความในมาตรา ๒๓
                แห่งพระราชบัญญัติว่าด้วยการปรับเป็นพินัย พ.ศ. ๒๕๖๕
                จึงขอส่งสำนวนการปรับเป็นพินัยพร้อมพยานหลักฐานมายังพนักงานอัยการเพื่อพิจารณาดำเนินคดีฟ้องศาลตามกฎหมายต่อไป
              </p>
            )}

            {/* Official Evidence Annex */}
            {fineCase.evidences.length > 0 && (
              <div className="mt-4 border border-black p-3.5 print:mt-3 print:p-3">
                <div className="mb-2.5 border-b border-black/40 pb-1 text-[14px] font-bold print:text-[13px]">
                  ภาพถ่ายพยานหลักฐานประกอบการกระทำความผิด (จำนวน{' '}
                  {fineCase.evidences.length} ภาพ)
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
                  {fineCase.evidences.map((ev, index) => (
                    <figure
                      key={ev.id}
                      className="break-inside-avoid border border-slate-700 bg-white"
                    >
                      <div className="aspect-video w-full overflow-hidden bg-white p-1">
                        <AuthenticatedEvidenceImage
                          caseId={fineCase.id}
                          evidenceId={ev.id}
                          alt={ev.caption || ev.originalName}
                          className="h-full w-full object-contain bg-white"
                        />
                      </div>
                      <figcaption className="border-t border-slate-700 px-2.5 py-1 text-[13px] leading-snug text-black print:text-[12px]">
                        <div className="font-bold">
                          ภาพที่ {index + 1}
                          {ev.caption ? `: ${ev.caption}` : ''}
                        </div>
                        <div className="text-[12px] text-slate-700 print:text-[11px]">
                          {ev.capturedAt
                            ? `จับภาพเมื่อ ${formatThaiDateTime(ev.capturedAt)}`
                            : `บันทึกเมื่อ ${formatThaiDateTime(ev.uploadedAt)}`}
                        </div>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}

            {/* Keep closing, signature, QR, and footer cleanly together */}
            <div className="break-inside-avoid pt-1">
              <p className="indent-10">จึงเรียนมาเพื่อทราบและดำเนินการ</p>

              {/* Official Signature Block (Right) + Electronic QR Verification (Left) */}
              <div className="mt-5 grid grid-cols-2 items-end gap-6 print:mt-4">
                <div>
                  {doc.verificationCode && (
                    <div className="inline-flex items-center gap-2.5 border border-black/70 p-2 text-[12px] print:text-[11px]">
                      <QrCodeImage
                        value={`${window.location.origin}/verify/${doc.verificationCode}`}
                        size={72}
                        alt={`QR ตรวจสอบเอกสาร ${doc.docNumber}`}
                      />
                      <div className="leading-snug">
                        <div className="font-bold">
                          ตรวจสอบความถูกต้องเอกสารราชการ
                        </div>
                        <div className="font-mono text-[10.5px]">
                          รหัส: {doc.verificationCode}
                        </div>
                        <div className="text-[11px] text-slate-700">
                          ออกด้วยระบบอิเล็กทรอนิกส์ Pinai Fine Police
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="text-center text-[14px] leading-relaxed print:text-[13px]">
                  <div className="mb-8 print:mb-7">
                    {isPhn21
                      ? `สั่ง ณ วันที่ ${formatOfficialThaiDate(doc.issuedAt)}`
                      : 'ขอแสดงความนับถือ'}
                  </div>
                  <div className="mb-0.5">
                    (ลงชื่อ) ........................................................
                  </div>
                  <div className="font-bold">
                    ({doc.issuedBy.rank} {doc.issuedBy.fullName})
                  </div>
                  <div>
                    {isPhn21
                      ? 'ผู้มีอำนาจสั่งปรับเป็นพินัย'
                      : isProsecutionSummary
                        ? 'ผู้บังคับบัญชาผู้มีอำนาจลงนามนำส่งสำนวน'
                        : 'พนักงานเจ้าหน้าที่ผู้มีอำนาจปรับเป็นพินัย'}
                  </div>
                  <div>{fineCase.station.name}</div>
                </div>
              </div>

              {/* Official Footer Contact Strip */}
              <div className="mt-5 border-t border-black/60 pt-2 text-[12px] leading-snug text-slate-700 print:mt-4 print:text-[11px]">
                <div>
                  งานจราจร {fineCase.station.name}{' '}
                  {formatOfficialProvince(fineCase.station.province)} •
                  รหัสเจ้าหน้าที่ผู้ออกเอกสาร: {doc.issuedBy.officerCode}
                </div>
                <div>
                  หมายเหตุ: ผู้ถูกกล่าวหาสามารถตรวจสอบสถานะ ยื่นคำชี้แจง
                  หรือยื่นคำร้องขอผ่อนชำระออนไลน์ได้ผ่านระบบ Citizen Portal
                  โดยใช้เลขที่สำนวนพินัยและเลขประจำตัวประชาชน ๑๓ หลัก
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
