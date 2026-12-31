import { useEffect, useState } from 'react';
import { Eye, EyeOff, Printer } from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import { Modal } from '../../shared/components/Modal';
import { CaseDocument, FineCaseDetail } from '../../shared/types/domain';
import { DOCUMENT_TYPE_LABELS } from '../../shared/constants/domain';
import {
  formatCurrency,
  formatThaiDateTime,
  toThaiDigits,
} from '../../shared/utils/format';
import { AuthenticatedEvidenceImage } from '../cases/AuthenticatedEvidenceImage';
import { QrCodeImage } from '../../shared/components/QrCodeImage';
import {
  expandPoliceRank,
  formatOfficialFineNumber,
  formatOfficialProvince,
  formatOfficialThaiDate,
  formatOfficialThaiDateParts,
  formatOfficialThaiTime,
  parseDocumentPayload,
} from './officialDocHelpers';
import { ProsecutionDossierPrintSheet } from './ProsecutionDossierPrintSheet';

interface DocumentPreviewModalProps {
  open: boolean;
  onClose: () => void;
  fineCase: FineCaseDetail;
  doc: CaseDocument | null;
  canRevealPii?: boolean;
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

export function DocumentPreviewModal({
  open,
  onClose,
  fineCase,
  doc,
  canRevealPii = false,
}: DocumentPreviewModalProps) {
  const [includeAnnexForms, setIncludeAnnexForms] = useState(true);
  const [revealedNationalId, setRevealedNationalId] = useState<string | null>(
    null,
  );
  const [revealingPii, setRevealingPii] = useState(false);

  useEffect(() => {
    if (!open) {
      setRevealedNationalId(null);
    }
  }, [open, fineCase.id]);

  const handleToggleRevealForDossier = async () => {
    if (revealedNationalId) {
      setRevealedNationalId(null);
      return;
    }
    setRevealingPii(true);
    try {
      const res = await apiFetch<{ nationalIdFormatted: string }>(
        `/cases/${fineCase.id}/reveal-national-id`,
        {
          method: 'POST',
          body: JSON.stringify({
            reason:
              'เปิดดูเลขประจำตัวประชาชน 13 หลักเพื่อจัดพิมพ์ชุดสำนวนส่งพนักงานอัยการ (แบบ พน. 4-1)',
          }),
        },
      );
      setRevealedNationalId(res.nationalIdFormatted);
    } catch {
      // keep masked if unauthorized
    } finally {
      setRevealingPii(false);
    }
  };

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

  const isPhn1 = doc.docType === 'PHN_1';
  const isPhn21 = doc.docType === 'PHN_2_1';
  const isProsecutionSummary = doc.docType === 'PROSECUTION_SUMMARY';
  const useMultiPageDossierFormat = isProsecutionSummary;
  const isDraftPreview = Boolean(payload.isDraftPreview);

  const formCode = isPhn1
    ? 'แบบ พหน.๑'
    : isPhn21
      ? 'แบบ พหน.๒-๑'
      : isProsecutionSummary
        ? 'แบบ พน. ๔-๑'
        : 'เอกสารประกอบสำนวนพินัย';

  const officialTitle = isPhn1
    ? 'หนังสือแจ้งข้อกล่าวหา (พหน.๑)'
    : isPhn21
      ? 'คำสั่งปรับเป็นพินัย (พหน.๒-๑)'
      : toThaiDigits(DOCUMENT_TYPE_LABELS[doc.docType]);

  const docSubject = isPhn1
    ? 'แจ้งข้อกล่าวหาการกระทำความผิดทางพินัย เพื่อให้โอกาสชี้แจงข้อเท็จจริงและแสดงพยานหลักฐาน'
    : isPhn21
      ? 'แจ้งคำสั่งให้ชำระค่าปรับเป็นพินัย ตามพระราชบัญญัติว่าด้วยการปรับเป็นพินัย พ.ศ. ๒๕๖๕'
      : DOCUMENT_TYPE_LABELS[doc.docType];

  const issuedDateParts = formatOfficialThaiDateParts(doc.issuedAt);
  const fullProvince = formatOfficialProvince(fineCase.station.province);
  const ticketNo = fineCase.ptmTicketNo || fineCase.caseNumber;
  const hasEvidences = fineCase.evidences.length > 0;
  const fullDossierPages = hasEvidences ? 9 : 8;
  const dossierPageCount =
    (includeAnnexForms ? 8 : 6) + (hasEvidences ? 1 : 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isPhn1
          ? `ตัวอย่างเอกสารราชการ: หนังสือแจ้งข้อกล่าวหา (พหน.๑)`
          : isProsecutionSummary
            ? `ชุดสำนวนพินัยจราจรส่งพนักงานอัยการ (แบบ พน. ๔-๑)`
            : `ตัวอย่างเอกสารราชการ: ${DOCUMENT_TYPE_LABELS[doc.docType]}`
      }
      maxWidthClass={useMultiPageDossierFormat ? 'max-w-5xl' : 'max-w-4xl'}
    >
      <div className="space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-police-900">
              เลขที่เอกสาร: {doc.docNumber}
            </span>
            {useMultiPageDossierFormat ? (
              <span className="rounded-full bg-police-900/10 px-2 py-0.5 font-medium text-police-900">
                ชุดสำนวนมาตรฐาน ตร. ({toThaiDigits(dossierPageCount)} หน้า A4)
              </span>
            ) : (
              <span className="text-slate-500">
                (รูปแบบหนังสือราชการ สำนักงานตำรวจแห่งชาติ A4)
              </span>
            )}
            {isDraftPreview && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                ฉบับร่างตัวอย่าง (ยังไม่ส่งอัยการ)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {useMultiPageDossierFormat && canRevealPii && (
              <button
                type="button"
                disabled={revealingPii}
                onClick={handleToggleRevealForDossier}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
              >
                {revealedNationalId ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    ซ่อนเลขบัตร ปชช. (Mask)
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    {revealingPii
                      ? 'กำลังบันทึก PDPA...'
                      : 'เปิดเลขบัตร 13 หลักเต็ม (ส่งอัยการ)'}
                  </>
                )}
              </button>
            )}
            {useMultiPageDossierFormat && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700 select-none">
                <input
                  type="checkbox"
                  checked={includeAnnexForms}
                  onChange={(e) => setIncludeAnnexForms(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-police-900 focus:ring-police-900"
                />
                รวมหน้าแนบทะเบียนราษฎร/ใบตอบรับไปรษณีย์ (ครบ{' '}
                {toThaiDigits(fullDossierPages)} หน้า)
              </label>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-police-900 px-3.5 py-1.5 font-semibold text-white hover:bg-police-800"
            >
              <Printer className="h-3.5 w-3.5" />
              พิมพ์เอกสาร A4 / บันทึก PDF
            </button>
          </div>
        </div>

        {useMultiPageDossierFormat ? (
          <ProsecutionDossierPrintSheet
            fineCase={fineCase}
            doc={doc}
            payload={payload}
            includeAnnexForms={includeAnnexForms}
            revealedNationalId={revealedNationalId}
          />
        ) : (
          /* Official Thai Government A4 Document Sheet (Royal Thai Police Saraban Format) */
          <div className="print-pages-stack rounded-xl bg-slate-200/75 p-3 sm:p-6">
            <div className="print-only-sheet font-official mx-auto max-w-[210mm] border border-slate-300 bg-white px-8 py-9 text-[15px] leading-[1.7] text-black shadow-md sm:px-[19mm] sm:py-[15mm] print:text-[13.5px] print:leading-[1.58]">
              {/* Top-right Form Code (matches พน. ๔-๑ positioning) */}
              <div className="flex justify-end text-[13px] leading-tight">
                <div className="text-right">
                  <span className="font-bold">{formCode}</span>
                  <span className="ml-1.5 text-slate-700">
                    (ฉบับที่ {toThaiDigits(doc.version)})
                  </span>
                </div>
              </div>

              {/* Centered Official Title above Garuda (matches Royal Thai Police Page 7) */}
              <div className="mt-1 text-center">
                <div className="text-[19px] font-bold tracking-wide print:text-[17px]">
                  {officialTitle}
                </div>
                <div className="text-[13.5px] text-slate-800 print:text-[12.5px]">
                  ตามพระราชบัญญัติว่าด้วยการปรับเป็นพินัย พ.ศ. ๒๕๖๕
                </div>
              </div>

              {/* 3-Column Official Royal Thai Police Saraban Header */}
              <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-start gap-3 text-[14px] leading-[1.6] print:text-[13px]">
                <div className="pt-9">
                  <div>
                    <span className="font-bold">ที่ ตช</span>{' '}
                    <span className="saraban-dot">
                      {toThaiDigits(doc.docNumber)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[13px]">
                    <span className="font-bold">คดีพินัยที่</span>{' '}
                    <span className="saraban-dot">
                      {toThaiDigits(fineCase.caseNumber)}
                    </span>
                  </div>
                </div>

                <div className="px-2 text-center">
                  <OfficialGarudaEmblem />
                </div>

                <div className="justify-self-end pt-7 text-left text-[13.5px] leading-[1.58] sm:min-w-[170px] print:min-w-[165px] print:text-[12.5px]">
                  <div className="font-bold">สำนักงานตำรวจแห่งชาติ</div>
                  <div>งานจราจร {fineCase.station.name}</div>
                  <div>{fullProvince}</div>
                </div>
              </div>

              {/* Saraban Centered-Right Dotted Official Date */}
              <div className="mt-3 text-center text-[14.5px] print:mt-2.5 print:text-[13.5px]">
                <span className="inline-block sm:ml-24 print:ml-24">
                  <span className="saraban-dot">{issuedDateParts.day}</span> เดือน{' '}
                  <span className="saraban-dot">{issuedDateParts.month}</span> พ.ศ.{' '}
                  <span className="saraban-dot">{issuedDateParts.year}</span>
                </span>
              </div>

              {/* Saraban Metadata Block (Compact Royal Thai Police Spacing) */}
              <div className="mt-4 space-y-1.5 text-[14.5px] leading-[1.65] print:mt-3 print:space-y-1 print:text-[13.5px]">
                <div className="grid grid-cols-[88px_1fr] gap-1.5">
                  <span className="font-bold">เรื่อง</span>
                  <span>{toThaiDigits(docSubject)}</span>
                </div>
                <div className="grid grid-cols-[88px_1fr] gap-1.5">
                  <span className="font-bold">เรียน</span>
                  <span>
                    <span className="font-semibold">
                      {fineCase.accused?.fullName || '-'}
                    </span>{' '}
                    <span className="text-[13.5px] print:text-[12.5px]">
                      (เลขประจำตัวประชาชน{' '}
                      {toThaiDigits(fineCase.accused?.nationalIdMasked || '-')})
                    </span>
                  </span>
                </div>
                <div className="grid grid-cols-[88px_1fr] gap-1.5">
                  <span className="font-bold">ที่อยู่</span>
                  <span>{toThaiDigits(fineCase.accused?.address || '-')}</span>
                </div>
                {fineCase.ptmTicketNo && (
                  <div className="grid grid-cols-[88px_1fr] gap-1.5">
                    <span className="font-bold">อ้างถึง</span>
                    <span>
                      ใบสั่งเจ้าพนักงานจราจร เลขที่{' '}
                      {toThaiDigits(fineCase.ptmTicketNo)}
                    </span>
                  </div>
                )}
                {fineCase.evidences.length > 0 && (
                  <div className="grid grid-cols-[88px_1fr] gap-1.5">
                    <span className="font-bold">สิ่งที่ส่งมาด้วย</span>
                    <span>
                      ภาพถ่ายพยานหลักฐานประกอบการกระทำความผิด จำนวน{' '}
                      {toThaiDigits(fineCase.evidences.length)} ภาพ
                    </span>
                  </div>
                )}
              </div>

              {/* Clean Formal Legal Paragraphs (Noisy multi-line dotted underlines removed) */}
              <div className="mt-4 space-y-3 text-justify text-[14.5px] leading-[1.75] print:mt-3 print:space-y-2.5 print:text-[13.5px] print:leading-[1.65]">
                <p className="indent-12">
                  ด้วยเมื่อวันที่ {formatOfficialThaiDate(snapIncidentAt)} เวลา{' '}
                  {formatOfficialThaiTime(snapIncidentAt)} ณ บริเวณ{' '}
                  {toThaiDigits(snapLocation)} เจ้าพนักงานจราจรได้ตรวจพบ
                  {toThaiDigits(snapVehicleType || 'ยานพาหนะ')} หมายเลขทะเบียน{' '}
                  <span className="font-bold">
                    {toThaiDigits(snapLicensePlate)}
                  </span>{' '}
                  กระทำความผิดทางพินัยฐาน “{' '}
                  <span className="font-bold">
                    {toThaiDigits(snapOffenseTitle)}
                  </span>{' '}
                  ” อันเป็นความผิดตาม{' '}
                  <span className="font-semibold">
                    {toThaiDigits(snapOffenseLawSection)}
                  </span>{' '}
                  (รหัสข้อหา {toThaiDigits(snapOffenseCode)})
                  {fineCase.evidences.length > 0 && (
                    <>
                      {' '}
                      ปรากฏรายละเอียดตามภาพถ่ายพยานหลักฐานประกอบสำนวนจำนวน{' '}
                      <span className="font-bold">
                        {toThaiDigits(fineCase.evidences.length)} ภาพ
                      </span>{' '}
                      ท้ายหนังสือฉบับนี้
                    </>
                  )}
                </p>

                {isPhn1 && (
                  <p className="indent-12">
                    อาศัยอำนาจตามความในมาตรา ๑๘ แห่งพระราชบัญญัติว่าด้วยการปรับเป็นพินัย
                    พ.ศ. ๒๕๖๕ จึงแจ้งข้อกล่าวหามายังท่านเพื่อให้โอกาสชี้แจงข้อเท็จจริง
                    แก้ข้อกล่าวหา และส่งพยานหลักฐานต่อเจ้าหน้าที่ของรัฐ ณ{' '}
                    {fineCase.station.name} หรือผ่านระบบอิเล็กทรอนิกส์ ภายในวันที่{' '}
                    <span className="font-bold">
                      {formatOfficialThaiDate(snapExplanationDueAt)}
                    </span>{' '}
                    (ไม่น้อยกว่า ๓๐ วันนับแต่วันที่ได้รับหนังสือนี้)
                    หากพ้นกำหนดเวลาดังกล่าว เจ้าหน้าที่ของรัฐจะพิจารณาดำเนินการออกคำสั่งปรับเป็นพินัยต่อไปตามกฎหมาย
                  </p>
                )}

                {isPhn21 && (
                  <>
                    <p className="indent-12">
                      พนักงานเจ้าหน้าที่ผู้มีอำนาจปรับเป็นพินัยได้พิจารณาข้อเท็จจริงและพยานหลักฐานครบถ้วนแล้ว
                      อาศัยอำนาจตามความในมาตรา ๒๒ แห่งพระราชบัญญัติว่าด้วยการปรับเป็นพินัย
                      พ.ศ. ๒๕๖๕ จึงมีคำสั่งให้ท่านชำระค่าปรับเป็นพินัยเป็นจำนวนเงิน{' '}
                      <span className="font-bold">
                        {toThaiDigits(formatCurrency(snapFineAmount))}
                      </span>{' '}
                      ภายในวันที่{' '}
                      <span className="font-bold">
                        {formatOfficialThaiDate(snapPaymentDueAt)}
                      </span>{' '}
                      ทั้งนี้ การชำระค่าปรับเป็นพินัยไม่ถือเป็นโทษทางอาญาและไม่มีการบันทึกประวัติอาชญากรรม
                      หากท่านไม่เห็นด้วยหรือไม่ชำระค่าปรับภายในกำหนด เจ้าหน้าที่จะสรุปสำนวนส่งพนักงานอัยการเพื่อฟ้องคดีต่อศาลตามมาตรา ๒๓ ต่อไป
                    </p>

                    {/* Official Payment Channels Strip matching Page 7 */}
                    <div className="my-2.5 grid grid-cols-1 gap-3 border border-black p-3 text-[12.5px] leading-[1.6] sm:grid-cols-2 print:grid-cols-2 print:text-[11.5px]">
                      <div>
                        <div className="font-bold">ข้อมูลสำหรับการชำระเงิน</div>
                        <div>
                          เลขที่อ้างอิง (Ref ๑):{' '}
                          <span className="font-semibold">
                            {toThaiDigits(ticketNo)}
                          </span>
                        </div>
                        <div>
                          จำนวนค่าปรับที่ต้องชำระ:{' '}
                          <span className="font-bold">
                            {formatOfficialFineNumber(snapFineAmount)} บาท
                          </span>
                        </div>
                        <div>
                          ครบกำหนดชำระ:{' '}
                          <span className="font-semibold">
                            {formatOfficialThaiDate(snapPaymentDueAt)}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="font-bold">ช่องทางในการชำระค่าปรับ</div>
                        <div>๑. ชำระ ณ {fineCase.station.name}</div>
                        <div>๒. ชำระผ่านธนาคารกรุงไทย / ATM / Mobile Banking</div>
                        <div>๓. ชำระออนไลน์ผ่านระบบ Citizen Portal / QR PromptPay</div>
                      </div>
                    </div>
                  </>
                )}

                {/* Official Evidence Annex */}
                {fineCase.evidences.length > 0 && (
                  <div className="mt-4 border border-black/80 p-3.5 print:mt-3 print:p-3">
                    <div className="mb-2.5 border-b border-black/40 pb-1 text-[14px] font-bold print:text-[13px]">
                      ภาพถ่ายพยานหลักฐานประกอบการกระทำความผิด (จำนวน{' '}
                      {toThaiDigits(fineCase.evidences.length)} ภาพ)
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
                      {fineCase.evidences.map((ev, index) => (
                        <figure
                          key={ev.id}
                          className="break-inside-avoid border border-black/70 bg-white"
                        >
                          <div className="aspect-video w-full overflow-hidden bg-white p-1">
                            <AuthenticatedEvidenceImage
                              caseId={fineCase.id}
                              evidenceId={ev.id}
                              alt={ev.caption || ev.originalName}
                              className="h-full w-full object-contain bg-white"
                            />
                          </div>
                          <figcaption className="border-t border-black/70 px-2.5 py-1 text-[13px] leading-snug text-black print:text-[12px]">
                            <div className="font-bold">
                              ภาพที่ {toThaiDigits(index + 1)}
                              {ev.caption ? `: ${toThaiDigits(ev.caption)}` : ''}
                            </div>
                            <div className="text-[12px] text-slate-700 print:text-[11px]">
                              {ev.capturedAt
                                ? `จับภาพเมื่อ ${toThaiDigits(formatThaiDateTime(ev.capturedAt))}`
                                : `บันทึกเมื่อ ${toThaiDigits(formatThaiDateTime(ev.uploadedAt))}`}
                            </div>
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  </div>
                )}

                {/* Keep closing, signature, QR, and footer cleanly together */}
                <div className="break-inside-avoid pt-1">
                  <p className="indent-12">จึงเรียนมาเพื่อทราบและดำเนินการ</p>

                  {/* Official Signature Block (Right) + Electronic QR Verification (Left) */}
                  <div className="mt-6 grid grid-cols-2 items-end gap-6 print:mt-4">
                    <div>
                      {doc.verificationCode && (
                        <div className="inline-flex items-center gap-2.5 border border-black/70 p-2 text-[12px] print:text-[11px]">
                          <QrCodeImage
                            value={`${window.location.origin}/verify/${doc.verificationCode}`}
                            size={68}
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

                    <div className="text-center text-[14px] leading-[1.65] print:text-[13px]">
                      <div className="mb-8 print:mb-7">
                        {isPhn21
                          ? `สั่ง ณ วันที่ ${formatOfficialThaiDate(doc.issuedAt)}`
                          : 'ขอแสดงความนับถือ'}
                      </div>
                      <div className="mb-1 flex items-baseline justify-center gap-2">
                        <span>{expandPoliceRank(doc.issuedBy.rank)}</span>
                        <span className="inline-block w-36 border-b border-dotted border-black/70" />
                      </div>
                      <div className="font-bold">({doc.issuedBy.fullName})</div>
                      <div>
                        {isPhn21
                          ? 'ผู้มีอำนาจสั่งปรับเป็นพินัย'
                          : 'พนักงานเจ้าหน้าที่ผู้มีอำนาจปรับเป็นพินัย'}
                      </div>
                      <div>{fineCase.station.name}</div>
                    </div>
                  </div>

                  {/* Official Footer Contact Strip */}
                  <div className="mt-6 border-t border-black/50 pt-2 text-[12px] leading-snug text-slate-700 print:mt-4 print:text-[11px]">
                    <div>
                      งานจราจร {fineCase.station.name} {fullProvince} •
                      รหัสเจ้าหน้าที่ผู้ออกเอกสาร:{' '}
                      {toThaiDigits(doc.issuedBy.officerCode)}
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
        )}
      </div>
    </Modal>
  );
}
