import { CaseDocument, FineCaseDetail } from '../../shared/types/domain';
import { formatThaiDateTime, toThaiDigits } from '../../shared/utils/format';
import { AuthenticatedEvidenceImage } from '../cases/AuthenticatedEvidenceImage';
import { QrCodeImage } from '../../shared/components/QrCodeImage';
import {
  DocumentPayloadSnapshot,
  expandPoliceRank,
  formatBareProvince,
  formatOfficialFineNumber,
  formatOfficialProvince,
  formatOfficialThaiDate,
  formatOfficialThaiDateParts,
  formatOfficialThaiTime,
} from './officialDocHelpers';

interface ProsecutionDossierPrintSheetProps {
  fineCase: FineCaseDetail;
  doc: CaseDocument;
  payload: DocumentPayloadSnapshot;
  includeAnnexForms: boolean;
  revealedNationalId?: string | null;
}

function SheetContainer({
  pageNumber,
  totalPages,
  children,
}: {
  pageNumber: number;
  totalPages: number;
  children: React.ReactNode;
}) {
  return (
    <section className="print-sheet-page font-official relative mx-auto w-full max-w-[210mm] min-h-[285mm] border border-slate-300 bg-white px-7 py-8 text-[14.5px] leading-[1.65] text-black shadow-md sm:px-[18mm] sm:py-[14mm] print:text-[13.5px] print:leading-[1.58]">
      <div className="no-print absolute top-2 right-3 rounded bg-slate-100 px-2 py-0.5 font-sans text-[10px] font-medium text-slate-500">
        หน้า {toThaiDigits(pageNumber)} / {toThaiDigits(totalPages)}
      </div>
      {children}
    </section>
  );
}

function GarudaImg({ sizeClass = 'h-[2.6cm] w-[2.6cm]' }: { sizeClass?: string }) {
  return (
    <img
      src="/garuda-th.jpg"
      alt="ตราครุฑพ่าห์"
      className={`mx-auto object-contain mix-blend-multiply select-none ${sizeClass}`}
    />
  );
}

function DotField({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <span className={`saraban-dot ${className}`}>{children}</span>;
}

export function ProsecutionDossierPrintSheet({
  fineCase,
  doc,
  payload,
  includeAnnexForms,
  revealedNationalId,
}: ProsecutionDossierPrintSheetProps) {
  const snapOffenseCode = payload.offenseCode || fineCase.offenseCode;
  const snapOffenseTitle = payload.offenseTitle || fineCase.offenseTitle;
  const snapOffenseLawSection =
    payload.offenseLawSection || fineCase.offenseLawSection;
  const snapLicensePlate = payload.licensePlate || fineCase.licensePlate;
  const snapVehicleType =
    payload.vehicleType || fineCase.vehicleType || 'ยานพาหนะ';
  const snapLocation = payload.location || fineCase.location;
  const snapIncidentAt = payload.incidentAt || fineCase.incidentAt;
  const snapFineAmount =
    typeof payload.fineAmount === 'number'
      ? payload.fineAmount
      : fineCase.fineAmount;
  const snapPaymentDueAt = payload.paymentDueAt ?? fineCase.paymentDueAt;
  const snapExplanationDueAt =
    payload.explanationDueAt ?? fineCase.explanationDueAt;
  const isPhn1 = doc.docType === 'PHN_1';
  const snapProsecutorRefNo = isPhn1
    ? doc.docNumber
    : (payload.prosecutorRefNo ?? fineCase.prosecutorRefNo ?? doc.docNumber);
  const snapProsecutorNotes =
    payload.prosecutorNotes ?? fineCase.prosecutorNotes;
  const snapReferredAt = isPhn1
    ? doc.issuedAt
    : (payload.referredAt ?? fineCase.referredAt ?? doc.issuedAt);

  // Locate latest approval round signers (Step 1 Officer, Step 2 Supervisor, Step 3 Commander)
  const latestRound = fineCase.approvalSteps.reduce(
    (max, s) => Math.max(max, s.round),
    0,
  );
  const currentSteps = fineCase.approvalSteps.filter(
    (s) => s.round === latestRound,
  );
  const step1Decider =
    currentSteps.find((s) => s.stepOrder === 1 && s.decidedBy)?.decidedBy ??
    fineCase.officer;
  const step2Decider =
    currentSteps.find((s) => s.stepOrder === 2 && s.decidedBy)?.decidedBy ??
    null;
  const step3Decider =
    currentSteps.find((s) => s.stepOrder === 3 && s.decidedBy)?.decidedBy ??
    doc.issuedBy;

  const phn21Doc =
    fineCase.documents.find((d) => d.docType === 'PHN_2_1') ??
    fineCase.documents.find((d) => d.docType === 'PHN_1') ??
    null;

  const refDate = formatOfficialThaiDateParts(snapReferredAt);
  const incidentDate = formatOfficialThaiDateParts(snapIncidentAt);
  const incidentTime = formatOfficialThaiTime(snapIncidentAt);
  const orderDate = formatOfficialThaiDateParts(
    phn21Doc?.issuedAt ?? fineCase.orderIssuedAt ?? fineCase.noticeIssuedAt ?? snapIncidentAt,
  );
  const paymentDueDate = formatOfficialThaiDateParts(snapPaymentDueAt);

  const bareProvince = formatBareProvince(fineCase.station.province);
  const fullProvince = formatOfficialProvince(fineCase.station.province);
  const ticketNo = fineCase.ptmTicketNo || fineCase.caseNumber;
  const fineFormatted = formatOfficialFineNumber(snapFineAmount);
  const accusedName = fineCase.accused?.fullName || '-';
  const accusedIdMasked = toThaiDigits(
    revealedNationalId || fineCase.accused?.nationalIdMasked || '-',
  );
  const accusedAddress = toThaiDigits(fineCase.accused?.address || '-');
  const hasEvidences = fineCase.evidences.length > 0;
  const totalPages = (includeAnnexForms ? 8 : 6) + (hasEvidences ? 1 : 0);
  const verifyUrl = doc.verificationCode
    ? `${window.location.origin}/verify/${doc.verificationCode}`
    : null;

  const primaryEvidence = fineCase.evidences[0] ?? null;

  let pageCursor = 0;
  const nextPage = () => {
    pageCursor += 1;
    return pageCursor;
  };

  return (
    <div className="print-only-sheet print-pages-stack space-y-6 rounded-xl bg-slate-200/75 p-3 sm:p-6">
      {/* ==================== หน้า ๑: ใบปะหน้า (หนังสือนำส่งสำนวนถึงอัยการ) ==================== */}
      <SheetContainer pageNumber={nextPage()} totalPages={totalPages}>
        <div className="flex min-h-[252mm] flex-col justify-between">
          <div>
            {/* 3-Column Official Saraban Header (Left: ที่ ตช | Center: Garuda | Right: Station) */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
              <div className="pt-12 text-[14.5px]">
                ที่ ตช{' '}
                <DotField className="font-semibold">
                  {toThaiDigits(snapProsecutorRefNo)}
                </DotField>
              </div>
              <div className="px-2 text-center">
                <GarudaImg sizeClass="h-[2.8cm] w-[2.8cm]" />
              </div>
              <div className="pt-10 pl-4 text-left text-[14px] leading-[1.6]">
                <div>
                  <DotField className="font-semibold">
                    {fineCase.station.name}
                  </DotField>
                </div>
                <div>
                  แขวง/ตำบล <DotField>.......................</DotField>
                </div>
                <div>
                  เขต/อำเภอ <DotField>.......................</DotField>
                </div>
                <div>
                  จังหวัด <DotField>{bareProvince}</DotField>
                </div>
              </div>
            </div>

            {/* Official Centered-Right Date */}
            <div className="mt-5 text-center text-[14.5px]">
              <span className="inline-block sm:ml-24 print:ml-24">
                <DotField>{refDate.day}</DotField> เดือน{' '}
                <DotField>{refDate.month}</DotField> พ.ศ.{' '}
                <DotField>{refDate.year}</DotField>
              </span>
            </div>

            {/* Subject / To / Enclosure */}
            <div className="mt-4 space-y-1.5 text-[14.5px]">
              <div>
                <span className="font-bold">เรื่อง</span>{' '}
                {isPhn1
                  ? 'แจ้งข้อกล่าวหาคดีว่าด้วยความผิดที่มีโทษปรับทางพินัย (พหน.๑)'
                  : 'ส่งสำนวนคดีว่าด้วยความผิดที่มีโทษปรับทางพินัย'}
              </div>
              <div>
                <span className="font-bold">เรียน</span>{' '}
                {isPhn1 ? (
                  <>
                    <DotField className="font-semibold">{accusedName}</DotField>{' '}
                    (เลขประจำตัวประชาชน <DotField>{accusedIdMasked}</DotField>)
                  </>
                ) : (
                  <>
                    <span>พนักงานอัยการผู้มีอำนาจดำเนินคดี</span>
                    {!bareProvince.includes('กรุงเทพ') && (
                      <span> (อัยการจังหวัด{bareProvince})</span>
                    )}
                  </>
                )}
              </div>
              <div>
                <span className="font-bold">สิ่งที่ส่งมาด้วย</span>{' '}
                สำนวนคดีพินัยที่{' '}
                <DotField className="font-semibold">
                  {toThaiDigits(fineCase.caseNumber)}
                </DotField>{' '}
                ลง <DotField>{refDate.full}</DotField>
              </div>
            </div>

            {/* Cover Letter Body Paragraphs */}
            <div className="mt-4 space-y-3 text-justify text-[14.5px] leading-[1.75]">
              <p className="indent-12">
                ด้วย <DotField>{fineCase.station.name}</DotField>{' '}
                {isPhn1
                  ? 'ขอแจ้งข้อกล่าวหาตามสำนวนคดีพินัยที่ '
                  : 'ขอทำการส่งสำนวนคดีพินัยที่ '}
                <DotField className="font-semibold">
                  {toThaiDigits(fineCase.caseNumber)}
                </DotField>{' '}
                คดีระหว่าง{' '}
                <DotField>
                  {fineCase.officer.rank} {fineCase.officer.fullName}{' '}
                  {fineCase.station.name}
                </DotField>{' '}
                เจ้าพนักงานจราจร/เจ้าหน้าที่ของรัฐ กับ{' '}
                <DotField className="font-semibold">{accusedName}</DotField>{' '}
                ผู้ถูกกล่าวหา
              </p>

              <p className="indent-12">
                ในความผิดฐาน “{' '}
                <DotField className="font-semibold">
                  {toThaiDigits(snapOffenseTitle)}
                </DotField>{' '}
                ” อันเป็นความผิดตาม
                <DotField>{toThaiDigits(snapOffenseLawSection)}</DotField>{' '}
                เนื่องด้วยความผิดฐานดังกล่าวมีโทษปรับสถานเดียว
                ซึ่งเป็นความผิดที่จะต้องปฏิบัติตามพระราชบัญญัติว่าด้วยความผิดที่มีโทษปรับทางพินัย
                พ.ศ. ๒๕๖๕{' '}
                {isPhn1 ? (
                  <>
                    จึงแจ้งข้อกล่าวหามายังท่านเพื่อให้โอกาสชี้แจงข้อเท็จจริงและแสดงพยานหลักฐานภายในวันที่{' '}
                    <DotField className="font-semibold">
                      {formatOfficialThaiDate(snapExplanationDueAt)}
                    </DotField>{' '}
                    (ไม่น้อยกว่า ๓๐ วันนับแต่วันที่ได้รับหนังสือนี้) พร้อมเอกสารที่เกี่ยวข้อง จำนวน{' '}
                    <DotField>{toThaiDigits(totalPages)}</DotField> แผ่น
                  </>
                ) : (
                  <>
                    มายังท่าน พร้อมเอกสารที่เกี่ยวข้อง จำนวน{' '}
                    <DotField>{toThaiDigits(totalPages)}</DotField> แผ่น
                  </>
                )}
              </p>

              <p className="indent-12">
                {isPhn1
                  ? 'จึงเรียนมาเพื่อทราบและดำเนินการ'
                  : 'จึงเรียนมาเพื่อโปรดพิจารณา'}
              </p>
            </div>

            {/* Commander / Officer Signature Block (Right) */}
            <div className="mt-14 ml-auto w-[62%] text-center text-[14.5px] leading-[1.7]">
              <div className="mb-8">ขอแสดงความนับถือ</div>
              <div className="mb-2 flex items-baseline justify-center gap-3">
                <span className="min-w-[110px] text-right">
                  {expandPoliceRank(step3Decider.rank)}
                </span>
                <span className="inline-block w-40 border-b border-dotted border-black/60" />
              </div>
              <div className="font-semibold">({step3Decider.fullName})</div>
              <div>
                <DotField>
                  {isPhn1
                    ? `พนักงานเจ้าหน้าที่ ${fineCase.station.name}`
                    : `ผู้กำกับการ${fineCase.station.name}`}
                </DotField>
              </div>
            </div>
          </div>

          {/* Bottom Footer + Electronic QR Verification */}
          <div className="mt-12 flex items-end justify-between gap-4 pt-4 text-[13px]">
            <div className="leading-[1.7]">
              <div>
                <DotField>{fineCase.station.name}</DotField>
              </div>
              <div>
                โทร{' '}
                <DotField>
                  {toThaiDigits(fineCase.station.phone || '๐๒-๒๑๕-๒๙๙๑')}
                </DotField>{' '}
                {fullProvince}
              </div>
            </div>

            {doc.verificationCode && verifyUrl && (
              <div className="inline-flex items-center gap-2 border border-black/60 p-1.5 text-[11px]">
                <QrCodeImage
                  value={verifyUrl}
                  size={56}
                  alt={`QR ตรวจสอบเอกสาร ${doc.docNumber}`}
                />
                <div className="leading-snug">
                  <div className="font-bold">ตรวจสอบเอกสารราชการ</div>
                  <div className="font-mono text-[10px]">
                    รหัส: {doc.verificationCode}
                  </div>
                  <div className="text-[10px] text-slate-700">
                    Pinai Fine Police
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </SheetContainer>

      {/* ==================== หน้า ๒: แบบ พน. ๔-๑ (รายละเอียดสำนวนคดีพินัย ส่วนที่ ๑) ==================== */}
      <SheetContainer pageNumber={nextPage()} totalPages={totalPages}>
        <div>
          {/* Top-right Form Code พน. ๔-๑ */}
          <div className="text-right text-[14px] font-semibold">พน. ๔-๑</div>

          {/* Centered Garuda + Royal Thai Police Heading */}
          <div className="-mt-4 text-center">
            <GarudaImg sizeClass="h-[2.6cm] w-[2.6cm]" />
            <div className="mt-1 text-[19px] font-bold tracking-wide">
              สำนักงานตำรวจแห่งชาติ
            </div>
            <div className="text-[16px] font-semibold">
              รายละเอียดสำนวนคดีพินัย
            </div>
          </div>

          {/* Case Number & Station Line */}
          <div className="mt-4 space-y-1 text-[14.5px]">
            <div>
              <span className="font-bold">คดีพินัยที่</span>{' '}
              <DotField className="font-semibold">
                {toThaiDigits(fineCase.caseNumber)}
              </DotField>
            </div>
            <div>
              <span className="font-bold">{fineCase.station.name}</span>{' '}
              <span className="font-bold">จังหวัด</span>{' '}
              <DotField>{bareProvince}</DotField>
            </div>
          </div>

          {/* Date Line */}
          <div className="mt-3 text-center text-[14.5px]">
            <span className="inline-block sm:ml-24 print:ml-24">
              <DotField>{refDate.day}</DotField> เดือน{' '}
              <DotField>{refDate.month}</DotField> พ.ศ.{' '}
              <DotField>{refDate.year}</DotField>
            </span>
          </div>

          {/* Addressee */}
          <div className="mt-2.5 text-[14.5px]">
            <span className="font-bold">เรียน</span>{' '}
            {bareProvince.includes('กรุงเทพ')
              ? 'อัยการพิเศษฝ่ายคดีศาลแขวงกรุงเทพมหานคร'
              : `อัยการจังหวัด${bareProvince}`}
          </div>

          {/* Accused & Offense Details */}
          <div className="mt-3 space-y-2 text-justify text-[14.5px] leading-[1.7]">
            <p className="indent-12">
              <span className="font-bold">ด้วย</span>{' '}
              <DotField className="font-semibold">{accusedName}</DotField>{' '}
              เลขประจำตัวบัตรประชาชน <DotField>{accusedIdMasked}</DotField>{' '}
              ที่อยู่ <DotField>{accusedAddress}</DotField>{' '}
              <span className="font-bold">
                ผู้ถูกกล่าวหา ถูกกล่าวหาว่า
              </span>{' '}
              กระทำความผิดทางพินัยตามกฎหมาย{' '}
              <DotField>{toThaiDigits(snapOffenseLawSection)}</DotField>
            </p>

            <div>
              <span className="font-bold">ข้อหา</span>{' '}
              <DotField className="font-semibold">
                {toThaiDigits(snapOffenseTitle)}
              </DotField>
            </div>

            <div>
              <span className="font-bold">วันเวลาที่เกิดเหตุ</span> เมื่อวันที่{' '}
              <DotField>{incidentDate.day}</DotField> เดือน{' '}
              <DotField>{incidentDate.month}</DotField> พ.ศ.{' '}
              <DotField>{incidentDate.year}</DotField> เวลา{' '}
              <DotField>{incidentTime}</DotField>
            </div>

            <div>
              <span className="font-bold">สถานที่เกิดเหตุ</span> บริเวณ{' '}
              <DotField>{toThaiDigits(snapLocation)}</DotField> {fullProvince}
            </div>

            <p className="indent-12">
              บัดนี้ ได้ทำการตรวจสอบข้อเท็จจริงและพยานหลักฐานเรียบร้อยแล้ว
              ข้อเท็จจริงฟังได้ ดังนี้
            </p>

            {/* Item 1 */}
            <p className="indent-12">
              ๑. เมื่อวันที่ {incidentDate.day} เดือน {incidentDate.month} พ.ศ.{' '}
              {incidentDate.year} เวลา {incidentTime} ในระหว่างที่{' '}
              {fineCase.officer.rank} {fineCase.officer.fullName}{' '}
              {fineCase.station.name} เจ้าพนักงานจราจร/เจ้าหน้าที่ของรัฐ
              ปฏิบัติหน้าที่บริเวณ {toThaiDigits(snapLocation)} {fullProvince}{' '}
              ได้ตรวจพบ {accusedName} ขับขี่ {toThaiDigits(snapVehicleType)}{' '}
              หมายเลขทะเบียน{' '}
              <span className="font-semibold">
                {toThaiDigits(snapLicensePlate)}
              </span>{' '}
              ฝ่าฝืนกฎหมายในข้อหา {toThaiDigits(snapOffenseTitle)}{' '}
              จึงได้แจ้งข้อกล่าวหาและออกใบสั่งเจ้าพนักงานจราจรเลขที่{' '}
              {toThaiDigits(ticketNo)} ตามกฎหมาย
            </p>

            {/* Item 2 */}
            <div className="space-y-1 pl-12">
              <p className="-indent-0">
                ๒. ได้รวบรวมพยานหลักฐานที่เกี่ยวข้องโดยตรวจสอบพยานเอกสาร คือ
              </p>
              <div className="space-y-1 pl-6">
                <div>
                  ๒.๑ ใบสั่งเจ้าพนักงานจราจร เลขที่{' '}
                  <DotField>{toThaiDigits(ticketNo)}</DotField>
                </div>
                <div>
                  ๒.๒ เอกสารการเป็นเจ้าของรถหรือผู้ครอบครองของรถทะเบียนดังกล่าว
                </div>
                <div>๒.๓ เอกสารยืนยันตัวตนและที่อยู่ของผู้ถูกกล่าวหา</div>
                <div>
                  ๒.๔ สำเนาหนังสือแจ้งข้อกล่าวหา / คำสั่งปรับเป็นพินัย
                  (พหน.๑ / พหน.๒-๑){' '}
                  {phn21Doc ? (
                    <>
                      (เลขที่{' '}
                      <DotField>{toThaiDigits(phn21Doc.docNumber)}</DotField>{' '}
                      ลงวันที่ <DotField>{orderDate.day}</DotField> เดือน{' '}
                      <DotField>{orderDate.month}</DotField> พ.ศ.{' '}
                      <DotField>{orderDate.year}</DotField>)
                    </>
                  ) : (
                    '(ตามรายการในสำนวน)'
                  )}
                </div>
                <div>
                  ๒.๕ หลักฐานอื่น (ภาพถ่ายพยานหลักฐานประกอบการกระทำความผิด จำนวน{' '}
                  {toThaiDigits(fineCase.evidences.length)} ภาพ)
                </div>
              </div>
            </div>

            {/* Summary of Facts Intro */}
            <div className="pt-1">
              <p className="indent-12 font-semibold">สรุปข้อเท็จจริงได้ ดังนี้</p>
              <p className="mt-1 indent-12">
                เมื่อวันที่ {incidentDate.day} เดือน {incidentDate.month} พ.ศ.{' '}
                {incidentDate.year} เวลา {incidentTime} ในระหว่างที่{' '}
                {fineCase.officer.rank} {fineCase.officer.fullName}{' '}
                {fineCase.station.name} ปฏิบัติหน้าที่บริเวณ{' '}
                {toThaiDigits(snapLocation)} {fullProvince} ได้ตรวจพบ{' '}
                {accusedName} ขับขี่ {toThaiDigits(snapVehicleType)} หมายเลขทะเบียน{' '}
                {toThaiDigits(snapLicensePlate)} ฝ่าฝืนกฎหมายในข้อหา{' '}
                {toThaiDigits(snapOffenseTitle)}
              </p>
            </div>
          </div>
        </div>
      </SheetContainer>

      {/* ==================== หน้า ๓: แบบ พน. ๔-๑ (ต่อ ข้อ ๓–๕ และลงนามคู่) ==================== */}
      <SheetContainer pageNumber={nextPage()} totalPages={totalPages}>
        <div className="space-y-3 text-justify text-[14.5px] leading-[1.72]">
          <p className="indent-12">
            {fineCase.officer.rank} {fineCase.officer.fullName}{' '}
            {fineCase.station.name} เจ้าพนักงานจราจร/เจ้าหน้าที่ของรัฐ
            จึงได้ดำเนินการออกใบสั่งเจ้าพนักงานจราจรเลขที่{' '}
            {toThaiDigits(ticketNo)} และหนังสือแจ้งข้อกล่าวหา (พหน.๑)
            พร้อมคำสั่งปรับเป็นพินัย (พหน.๒-๑) เพื่อให้ผู้ถูกกล่าวหานำไปชำระค่าปรับตามที่กำหนด
            {snapPaymentDueAt && (
              <>
                {' '}
                โดยครบกำหนดชำระค่าปรับเมื่อวันที่ {paymentDueDate.day} เดือน{' '}
                {paymentDueDate.month} พ.ศ. {paymentDueDate.year}
              </>
            )}{' '}
            ต่อมาจนถึงปัจจุบันผู้ถูกกล่าวหายังไม่ได้ชำระค่าปรับเป็นพินัยแต่อย่างใด
          </p>

          {/* Item 3 */}
          <p className="indent-12">
            ๓. เจ้าหน้าที่ของรัฐผู้กล่าวหาได้ ดำเนินการตาม มาตรา ๑๔๐ และ ๑๔๐/๑
            แห่งพระราชบัญญัติจราจรทางบก พ.ศ. ๒๕๒๒ อันถือเป็นข้อยกเว้นตามมาตรา ๒๒
            ในการแจ้งข้อกล่าวหาและคำสั่งปรับเป็นพินัยตามมาตรา ๑๘, ๑๙, ๒๐, ๒๑ และ ๒๒
            แห่งพระราชบัญญัติว่าด้วยการปรับเป็นพินัย พ.ศ. ๒๕๖๕ ครบถ้วนแล้ว
          </p>

          {/* Item 4 */}
          <p className="indent-12">
            ๔. ได้แจ้งข้อกล่าวหาและสรุปพยานหลักฐานที่สนับสนุนข้อกล่าวหา
            และคำสั่งปรับเป็นพินัย พร้อมทั้งได้ให้โอกาสผู้ถูกกล่าวหา ซึ่ง{' '}
            <DotField>{accusedName}</DotField>{' '}
            {fineCase.explanationText ? (
              <>
                ผู้ถูกกล่าวหาได้ยื่นคำชี้แจงเมื่อวันที่{' '}
                {formatOfficialThaiDate(fineCase.explanationAt)} ความว่า “{' '}
                {toThaiDigits(fineCase.explanationText)} ”
                ซึ่งเจ้าหน้าที่ได้พิจารณาแล้วเห็นว่ายังรับฟังไม่ได้
              </>
            ) : (
              'ผู้ถูกกล่าวหามิได้ให้ถ้อยคำหรือชี้แจงแก้ข้อกล่าวหาแต่อย่างใด'
            )}
          </p>

          {/* Item 5 */}
          <p className="indent-12">
            ๕. การพิจารณาโทษปรับเป็นพินัยและความเห็นของเจ้าหน้าที่ของรัฐผู้ออกคำสั่งปรับเป็นพินัย
            พิจารณาแล้วเห็นว่า ผู้ถูกกล่าวหาได้กระทำความผิดจริงฐาน “{' '}
            <DotField className="font-semibold">
              {toThaiDigits(snapOffenseTitle)}
            </DotField>{' '}
            ” อันเป็นความผิดตาม{' '}
            <DotField>{toThaiDigits(snapOffenseLawSection)}</DotField>{' '}
            ซึ่งความผิดฐานดังกล่าวมีโทษปรับสถานเดียว อยู่ในอำนาจการดำเนินการ
            ตามพระราชบัญญัติว่าด้วยการปรับเป็นพินัย พ.ศ. ๒๕๖๕
            และเจ้าหน้าที่ของรัฐได้มีคำสั่งปรับทางพินัยตามเลขที่{' '}
            <DotField>{toThaiDigits(phn21Doc?.docNumber || ticketNo)}</DotField>{' '}
            ลงวันที่ <DotField>{orderDate.day}</DotField> เดือน{' '}
            <DotField>{orderDate.month}</DotField> พ.ศ.{' '}
            <DotField>{orderDate.year}</DotField> เป็นจำนวน{' '}
            <DotField className="font-semibold">{fineFormatted}</DotField> บาท
            และในปัจจุบันผู้ถูกกล่าวหายังไม่ได้ชำระค่าปรับแต่อย่างใด
            {snapProsecutorNotes && (
              <>
                {' '}
                ความเห็นเพิ่มเติม:{' '}
                <span>{toThaiDigits(snapProsecutorNotes)}</span>
              </>
            )}
          </p>

          <p className="indent-12">
            จึงขอสรุปข้อเท็จจริง ข้อกฎหมาย พยานหลักฐาน และส่งสำนวนให้พนักงานอัยการ
            เพื่อดำเนินการฟ้องคดีต่อศาล ตามมาตรา ๒๓ แห่งพระราชบัญญัติว่าด้วยการปรับเป็นพินัย
            พ.ศ. ๒๕๖๕ ต่อไป ทั้งนี้ ได้แนบเอกสารที่เกี่ยวข้องเพื่อพิสูจน์การกระทำผิด
            ของผู้ถูกกล่าวหามาด้วยแล้ว
          </p>

          <p className="indent-12">จึงเสนอสำนวนคดีพินัยมาเพื่อโปรดพิจารณาต่อไป</p>

          {/* Dual Signature Block matching Page 3 */}
          <div className="mt-10 ml-auto w-[72%] space-y-10 pt-2 text-[14.5px] leading-[1.7]">
            <div className="text-center">ขอแสดงความนับถือ</div>

            {/* Signer 1: Officer */}
            <div className="text-center">
              <div className="flex items-baseline justify-center gap-2">
                <span>ลงชื่อ {expandPoliceRank(step1Decider.rank)}</span>
                <span className="inline-block w-44 border-b border-dotted border-black/70" />
                <span>เจ้าหน้าที่ของรัฐ</span>
              </div>
              <div className="mt-1">
                ( <DotField>{step1Decider.fullName}</DotField> )
              </div>
              <div>
                <DotField>พนักงานเจ้าหน้าที่ {fineCase.station.name}</DotField>
              </div>
            </div>

            {/* Signer 2: Supervisor */}
            <div className="text-center">
              <div className="flex items-baseline justify-center gap-2">
                <span>
                  ลงชื่อ{' '}
                  {step2Decider
                    ? expandPoliceRank(step2Decider.rank)
                    : 'พันตำรวจโท'}
                </span>
                <span className="inline-block w-44 border-b border-dotted border-black/70" />
                <span>เจ้าหน้าที่ของรัฐ</span>
              </div>
              <div className="mt-1">
                ({' '}
                <DotField>
                  {step2Decider
                    ? step2Decider.fullName
                    : '...........................................'}
                </DotField>{' '}
                )
              </div>
              <div>
                <DotField>หัวหน้างานจราจร {fineCase.station.name}</DotField>
              </div>
            </div>
          </div>
        </div>
      </SheetContainer>

      {/* ==================== หน้า ๔: สำเนาใบสั่งเจ้าพนักงานจราจร ==================== */}
      <SheetContainer pageNumber={nextPage()} totalPages={totalPages}>
        <div>
          <h2 className="mb-4 text-center text-[22px] font-bold">
            สำเนาใบสั่งเจ้าพนักงานจราจร
          </h2>

          {/* Official 2-Column Traffic Ticket Frame */}
          <div className="border-y-2 border-black py-3">
            <div className="grid grid-cols-2 divide-x divide-black">
              {/* Left Column */}
              <div className="space-y-2 pr-4 text-[11.5px] leading-[1.45]">
                <div className="flex items-center justify-center gap-3 pb-1">
                  <div className="print-exact-color flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border-2 border-red-600 p-1 text-center text-[9px] leading-tight font-bold text-red-700">
                    <span>ประทับตราหน่วยงานที่ออก</span>
                    <span>ใบสั่งด้วยหมึก/ชาดสีแดง</span>
                    <span className="mt-0.5 text-[8.5px] font-semibold">
                      {fineCase.station.name}
                    </span>
                  </div>
                  <GarudaImg sizeClass="h-16 w-16" />
                </div>

                <div className="text-center">
                  <div className="text-[13px] font-bold">
                    ใบสั่งเจ้าพนักงานจราจร
                  </div>
                  <div className="text-[10.5px] font-semibold">
                    Traffic Ticket Issued by Traffic Officer
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-black pt-2">
                  <div>
                    <div className="font-semibold">
                      ชื่อผู้ขับขี่ เจ้าของ หรือผู้ครอบครอง{' '}
                      <span className="font-normal text-slate-600">
                        (Name of driver, owner or possessor)
                      </span>
                    </div>
                    <div className="border-b border-dotted border-black font-bold">
                      {accusedName}
                    </div>
                  </div>

                  <div>
                    <div className="font-semibold">
                      เลขประจำตัวประชาชน / เลขที่หนังสือเดินทาง{' '}
                      <span className="font-normal text-slate-600">
                        (Identification No.)
                      </span>
                    </div>
                    <div className="border-b border-dotted border-black">
                      {accusedIdMasked}
                    </div>
                  </div>

                  <div>
                    <div className="font-semibold">
                      ที่อยู่{' '}
                      <span className="font-normal text-slate-600">
                        (Address)
                      </span>
                    </div>
                    <div className="border-b border-dotted border-black">
                      {accusedAddress}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-black/50 pt-1.5">
                    <div>
                      <div className="font-semibold">ข้อมูลรถ / ประเภท</div>
                      <div className="border-b border-dotted border-black">
                        {toThaiDigits(snapVehicleType)}
                      </div>
                    </div>
                    <div>
                      <div className="font-semibold">หมายเลขทะเบียน</div>
                      <div className="border-b border-dotted border-black font-bold">
                        {toThaiDigits(snapLicensePlate)}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-black/50 pt-1.5">
                    <div className="font-semibold">
                      ข้อหา{' '}
                      <span className="font-normal text-slate-600">
                        (Charge)
                      </span>
                    </div>
                    <div className="border-b border-dotted border-black font-semibold">
                      [{toThaiDigits(snapOffenseCode)}]{' '}
                      {toThaiDigits(snapOffenseTitle)}
                    </div>
                    <div className="border-b border-dotted border-black text-[11px]">
                      {toThaiDigits(snapOffenseLawSection)}
                    </div>
                  </div>

                  <div className="border-t border-black/50 pt-1.5">
                    <div className="font-semibold">
                      เหตุเกิดที่{' '}
                      <span className="font-normal text-slate-600">
                        (Place of incident)
                      </span>
                    </div>
                    <div className="border-b border-dotted border-black">
                      {toThaiDigits(snapLocation)} {fullProvince}
                    </div>
                  </div>

                  <div>
                    <span className="font-semibold">เมื่อวันที่</span>{' '}
                    <DotField>{incidentDate.day}</DotField>{' '}
                    <span className="font-semibold">เดือน</span>{' '}
                    <DotField>{incidentDate.month}</DotField>{' '}
                    <span className="font-semibold">พ.ศ.</span>{' '}
                    <DotField>{incidentDate.year}</DotField>{' '}
                    <span className="font-semibold">เวลา</span>{' '}
                    <DotField>{incidentTime}</DotField>
                  </div>

                  <div className="border-t border-black/50 pt-2 text-[10px] leading-snug text-slate-800">
                    อาศัยอำนาจตามความในมาตรา ๑๔๐ วรรคสี่ และมาตรา ๑๔๑ แห่ง พ.ร.บ.
                    จราจรทางบก พ.ศ. ๒๕๒๒ ซึ่งแก้ไขเพิ่มเติมโดย พ.ร.บ. จราจรทางบก
                    (ฉบับที่ ๑๒) พ.ศ. ๒๕๖๒ ให้ผู้ขับขี่ เจ้าของรถ หรือผู้ครอบครองรถ
                    ที่ได้รับใบสั่ง ไปชำระค่าปรับภายในระยะเวลาที่ระบุไว้ในใบสั่งนี้
                  </div>

                  <div className="border-t border-black pt-1.5">
                    <div className="font-semibold">
                      ผู้ออกใบสั่ง (Officer issuing traffic ticket)
                    </div>
                    <div className="grid grid-cols-[1fr_auto] gap-2">
                      <div>
                        ชื่อ{' '}
                        <DotField>
                          {fineCase.officer.rank} {fineCase.officer.fullName}
                        </DotField>
                      </div>
                      <div>
                        รหัส{' '}
                        <DotField>
                          {toThaiDigits(fineCase.officer.officerCode)}
                        </DotField>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-black/50 pt-1.5">
                    <div className="font-semibold">
                      ชื่อผู้ได้รับใบสั่ง (Receiver&apos;s name)
                    </div>
                    <div className="border-b border-dotted border-black">
                      {accusedName}
                    </div>
                    <div className="mt-1 font-semibold">
                      ที่อยู่ผู้ได้รับใบสั่ง (Receiver&apos;s address)
                    </div>
                    <div className="border-b border-dotted border-black">
                      {accusedAddress}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column */}
              <div className="flex flex-col justify-between pl-4 text-[11.5px] leading-[1.45]">
                <div className="space-y-2.5">
                  <div className="grid grid-cols-[1fr_130px] items-center gap-2">
                    <div>
                      <div className="font-bold">เลขที่ใบสั่ง</div>
                      <div className="text-[10px] text-slate-600">
                        Traffic ticket no.
                      </div>
                    </div>
                    <div className="border border-black px-2 py-1 text-center font-bold">
                      {toThaiDigits(ticketNo)}
                    </div>
                  </div>

                  <div className="grid grid-cols-[1fr_130px] items-center gap-2">
                    <div>
                      <div className="font-bold">
                        ค่าปรับตามเกณฑ์ที่ผู้บัญชาการตำรวจแห่งชาติกำหนด
                      </div>
                      <div className="text-[10px] text-slate-600">
                        Amount of fine
                      </div>
                    </div>
                    <div className="border border-black px-2 py-1 text-center font-bold">
                      {fineFormatted} บาท
                    </div>
                  </div>

                  <div className="grid grid-cols-[1fr_130px] items-center gap-2">
                    <div>
                      <div className="font-bold">ชำระค่าปรับภายในวันที่</div>
                      <div className="text-[10px] text-slate-600">Due date</div>
                    </div>
                    <div className="border border-black px-2 py-1 text-center font-semibold">
                      {snapPaymentDueAt
                        ? formatOfficialThaiDate(snapPaymentDueAt)
                        : '-'}
                    </div>
                  </div>

                  <div className="grid grid-cols-[1fr_130px] items-center gap-2">
                    <div>
                      <div className="font-bold">เลขที่สำนวนพินัย</div>
                      <div className="text-[10px] text-slate-600">
                        Pinai case no.
                      </div>
                    </div>
                    <div className="border border-black px-2 py-1 text-center font-semibold">
                      {toThaiDigits(fineCase.caseNumber)}
                    </div>
                  </div>

                  <div className="border-t border-black pt-2">
                    <div>
                      <span className="font-bold">หน่วยงานผู้ออกใบสั่ง:</span>{' '}
                      <DotField>{fineCase.station.name}</DotField>
                    </div>
                    <div>
                      <span className="font-bold">จังหวัด:</span>{' '}
                      <DotField>{fullProvince}</DotField>
                    </div>
                    <div>
                      <span className="font-bold">รหัสหน่วย:</span>{' '}
                      <DotField>{toThaiDigits(fineCase.station.code)}</DotField>
                    </div>
                  </div>

                  {/* Evidence Box */}
                  <div className="pt-1">
                    <div className="mb-1 text-center font-bold">
                      พยานหลักฐาน
                      <div className="text-[10.5px] font-normal">Evidence</div>
                    </div>
                    {primaryEvidence ? (
                      <div className="flex h-[240px] w-full items-center justify-center overflow-hidden border border-black bg-white p-2">
                        <AuthenticatedEvidenceImage
                          caseId={fineCase.id}
                          evidenceId={primaryEvidence.id}
                          alt={`ภาพพยานหลักฐานในใบสั่ง ${ticketNo}`}
                          className="h-full w-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="border border-dashed border-black/60 bg-slate-50 px-3 py-5 text-center text-[11px] leading-relaxed text-slate-700">
                        ไม่มีภาพถ่ายประกอบความผิดแนบ
                        <div className="text-[10px] text-slate-500">
                          (ออกใบสั่งโดยเจ้าพนักงานจราจร / พบการกระทำผิดซึ่งหน้า)
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Verification Strip */}
                <div className="mt-4 flex items-center justify-between border-t border-black pt-2">
                  <div className="text-[10.5px]">
                    <div className="font-bold">เลขที่อ้างอิงใบสั่ง</div>
                    <div className="font-mono text-[10px]">
                      {toThaiDigits(ticketNo)}
                    </div>
                  </div>
                  {verifyUrl && (
                    <QrCodeImage
                      value={verifyUrl}
                      size={48}
                      alt={`QR ใบสั่ง ${ticketNo}`}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </SheetContainer>

      {/* ==================== หน้า ๕: ภาพถ่ายการกระทำผิด (แสดงเฉพาะสำนวนที่มีรูปภาพแนบ) ==================== */}
      {hasEvidences && (
        <SheetContainer pageNumber={nextPage()} totalPages={totalPages}>
          <div className="print-a4-frame flex flex-col">
            <h2 className="text-center text-[22px] font-bold">
              ภาพถ่ายการกระทำผิด
            </h2>
            <div className="mt-1 mb-5 text-center text-[13.5px] text-slate-700">
              ภาพถ่ายพยานหลักฐานประกอบการกระทำความผิด (จำนวน{' '}
              {toThaiDigits(fineCase.evidences.length)} ภาพ)
            </div>

            <div
              className={`grid flex-1 gap-5 ${
                fineCase.evidences.length === 1
                  ? 'grid-cols-1 place-items-center'
                  : 'grid-cols-1 sm:grid-cols-2 print:grid-cols-2'
              }`}
            >
              {fineCase.evidences.map((ev, index) => (
                <figure
                  key={ev.id}
                  className={`break-inside-avoid border border-black/80 bg-white ${
                    fineCase.evidences.length === 1 ? 'w-full max-w-[155mm]' : 'w-full'
                  }`}
                >
                  <div
                    className={`w-full overflow-hidden bg-white p-1.5 ${
                      fineCase.evidences.length === 1
                        ? 'aspect-[4/3]'
                        : 'aspect-video'
                    }`}
                  >
                    <AuthenticatedEvidenceImage
                      caseId={fineCase.id}
                      evidenceId={ev.id}
                      alt={ev.caption || ev.originalName}
                      className="h-full w-full object-contain bg-white"
                    />
                  </div>
                  <figcaption className="border-t border-black/80 px-3 py-1.5 text-[13px] leading-snug text-black">
                    <div className="font-bold">
                      ภาพที่ {toThaiDigits(index + 1)}
                      {ev.caption ? `: ${toThaiDigits(ev.caption)}` : ''}
                    </div>
                    <div className="text-[12px] text-slate-700">
                      {ev.capturedAt
                        ? `จับภาพเมื่อ ${toThaiDigits(formatThaiDateTime(ev.capturedAt))}`
                        : `บันทึกเมื่อ ${toThaiDigits(formatThaiDateTime(ev.uploadedAt))}`}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </SheetContainer>
      )}

      {/* ==================== หน้า ๖ (เสริม): ข้อมูลทะเบียนราษฎรกรมการปกครอง ==================== */}
      {includeAnnexForms && (
        <SheetContainer pageNumber={nextPage()} totalPages={totalPages}>
          <div className="print-a4-frame flex flex-col">
            <h2 className="mb-5 text-center text-[22px] font-bold">
              ข้อมูลทะเบียนราษฎรกรมการปกครอง
            </h2>

            <div className="mx-auto w-full max-w-[155mm] space-y-2.5 text-[12.5px] leading-[1.65]">
              <div className="text-center text-[14px] font-bold">
                แบบตรวจสอบข้อมูลทะเบียนราษฎรและยืนยันตัวตนผู้ถูกกล่าวหา
              </div>

              <div className="text-right">
                <div>
                  เขียนที่ <DotField>{fineCase.station.name}</DotField>
                </div>
                <div>
                  วันที่ <DotField>{refDate.day}</DotField> เดือน{' '}
                  <DotField>{refDate.month}</DotField> พ.ศ.{' '}
                  <DotField>{refDate.year}</DotField>
                </div>
              </div>

              <div>
                <span className="font-bold">เรื่อง</span>{' '}
                ขอตรวจสอบข้อมูลทะเบียนราษฎรเพื่อประกอบสำนวนคดีพินัย
              </div>
              <div>
                <span className="font-bold">เรียน</span>{' '}
                นายทะเบียนกลาง / สำนักทะเบียนกรมการปกครอง
              </div>

              <p className="indent-10">
                ด้วย <DotField>{fineCase.station.name}</DotField> อยู่ระหว่างดำเนินการจัดทำสำนวนคดีพินัยที่{' '}
                <DotField>{toThaiDigits(fineCase.caseNumber)}</DotField>{' '}
                ตามพระราชบัญญัติว่าด้วยการปรับเป็นพินัย พ.ศ. ๒๕๖๕
                จึงขอตรวจสอบและแนบข้อมูลยืนยันตัวตนและที่อยู่ตามทะเบียนราษฎรของผู้ถูกกล่าวหา ดังนี้
              </p>

              <table className="my-3 w-full border-collapse border border-black text-[12.5px]">
                <tbody>
                  <tr>
                    <td className="w-[38%] border border-black bg-slate-50 px-3 py-1.5 font-bold">
                      ชื่อ-นามสกุล ผู้ถูกกล่าวหา
                    </td>
                    <td className="border border-black px-3 py-1.5 font-semibold">
                      {accusedName}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black bg-slate-50 px-3 py-1.5 font-bold">
                      เลขประจำตัวประชาชน (PDPA)
                    </td>
                    <td className="border border-black px-3 py-1.5">
                      {accusedIdMasked}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black bg-slate-50 px-3 py-1.5 font-bold">
                      ที่อยู่ตามทะเบียนราษฎร / ที่จัดส่งเอกสาร
                    </td>
                    <td className="border border-black px-3 py-1.5">
                      {accusedAddress}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black bg-slate-50 px-3 py-1.5 font-bold">
                      หมายเลขโทรศัพท์ติดต่อ
                    </td>
                    <td className="border border-black px-3 py-1.5">
                      {toThaiDigits(fineCase.accused?.phone || '-')}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black bg-slate-50 px-3 py-1.5 font-bold">
                      ข้อมูลยานพาหนะที่เกี่ยวข้อง
                    </td>
                    <td className="border border-black px-3 py-1.5">
                      {toThaiDigits(snapVehicleType)} ทะเบียน{' '}
                      {toThaiDigits(snapLicensePlate)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="space-y-1 pt-2">
                <div className="font-bold">เอกสารตรวจสอบที่แนบประกอบ</div>
                <div>☐ สำเนาแบบรายการบุคคล (ท.ร. ๑๔) จากฐานข้อมูลกรมการปกครอง</div>
                <div>☐ สำเนาข้อมูลทะเบียนยานพาหนะ จากกรมการขนส่งทางบก</div>
                <div>☐ เอกสารยืนยันตัวตนอื่น ๆ (ระบุ) ........................................................</div>
              </div>

              <div className="mt-10 ml-auto w-[60%] text-center">
                <div className="mb-8">ขอแสดงความนับถือ</div>
                <div>ลงชื่อ ........................................................ ผู้ตรวจสอบ</div>
                <div className="mt-1">
                  ({step1Decider.rank} {step1Decider.fullName})
                </div>
                <div>{fineCase.station.name}</div>
              </div>
            </div>
          </div>
        </SheetContainer>
      )}

      {/* ==================== หน้า ๗: หนังสือแจ้งการไม่ปฏิบัติตามใบสั่ง / คำสั่งปรับ (พหน.๒-๑) ==================== */}
      <SheetContainer pageNumber={nextPage()} totalPages={totalPages}>
        <div className="flex min-h-[252mm] flex-col justify-between text-[13.5px] leading-[1.55]">
          <div>
            <h2 className="text-center text-[18px] font-bold">
              หนังสือแจ้งการไม่ปฏิบัติตามใบสั่ง
            </h2>
            <div className="text-center text-[12.5px]">
              คำสั่งปรับเป็นพินัย (พหน.๒-๑) ตามพระราชบัญญัติว่าด้วยการปรับเป็นพินัย พ.ศ. ๒๕๖๕
            </div>

            {/* 3-Column Header matching Page 7 */}
            <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-start gap-2">
              <div className="pt-2">
                ที่ ตช{' '}
                <DotField>
                  {toThaiDigits(phn21Doc?.docNumber || doc.docNumber)}
                </DotField>
              </div>
              <div className="px-2 text-center">
                <GarudaImg sizeClass="h-[2.3cm] w-[2.3cm]" />
              </div>
              <div className="pl-3 text-left text-[12.5px] leading-[1.5]">
                <div className="font-semibold">สำนักงานตำรวจแห่งชาติ</div>
                <div>งานจราจร {fineCase.station.name}</div>
                <div>{fullProvince}</div>
                <div>รหัสหน่วย {toThaiDigits(fineCase.station.code)}</div>
              </div>
            </div>

            {/* Date */}
            <div className="mt-1 text-center text-[13px]">
              <DotField>{orderDate.day}</DotField> เดือน{' '}
              <DotField>{orderDate.month}</DotField> พ.ศ.{' '}
              <DotField>{orderDate.year}</DotField>
            </div>

            {/* Subject / To */}
            <div className="mt-2 space-y-1">
              <div>
                <span className="font-bold">เรื่อง</span> แจ้งเตือนให้ชำระค่าปรับเป็นพินัย
              </div>
              <div>
                <span className="font-bold">เรียน</span>{' '}
                <DotField className="font-semibold">{accusedName}</DotField>
              </div>
            </div>

            {/* Dotted Body Paragraph matching Page 7 */}
            <div className="mt-2 space-y-1.5 text-justify leading-[1.65]">
              <p className="indent-10">
                ด้วยเมื่อวันที่ <DotField>{incidentDate.full}</DotField>{' '}
                หน่วยงาน <DotField>{fineCase.station.name}</DotField>{' '}
                ได้ออกหรือส่งใบสั่งเลขที่{' '}
                <DotField className="font-semibold">
                  {toThaiDigits(ticketNo)}
                </DotField>{' '}
                ถึงเจ้าของหรือผู้ขับขี่ซึ่งเป็นผู้ขับขี่{' '}
                <DotField className="font-semibold">{accusedName}</DotField>{' '}
                ประเภท <DotField>{toThaiDigits(snapVehicleType)}</DotField>{' '}
                หมายเลขทะเบียน{' '}
                <DotField className="font-semibold">
                  {toThaiDigits(snapLicensePlate)}
                </DotField>{' '}
                ซึ่งได้ทำความผิดในข้อหา{' '}
                <DotField className="font-semibold">
                  {toThaiDigits(snapOffenseTitle)}
                </DotField>{' '}
                ({toThaiDigits(snapOffenseLawSection)})
              </p>

              <p>
                เหตุเกิดที่ <DotField>{toThaiDigits(snapLocation)}</DotField>{' '}
                เมื่อวันที่ <DotField>{incidentDate.full}</DotField>{' '}
                ครบกำหนดระยะเวลาชำระค่าปรับเมื่อวันที่{' '}
                <DotField>
                  {snapPaymentDueAt
                    ? formatOfficialThaiDate(snapPaymentDueAt)
                    : '-'}
                </DotField>{' '}
                นั้น
              </p>

              <p className="indent-10">
                จึงแจ้งให้ท่านทราบถึงการไม่ปฏิบัติตามใบสั่งดังกล่าวข้างต้น
                อาศัยอำนาจตามความในมาตรา ๑๔๑/๑ แห่งพระราชบัญญัติจราจรทางบก พ.ศ.
                ๒๕๒๒ และมาตรา ๒๒ แห่งพระราชบัญญัติว่าด้วยการปรับเป็นพินัย พ.ศ.
                ๒๕๖๕ จึงให้ท่านไปชำระค่าปรับที่ค้างชำระจำนวน{' '}
                <DotField className="font-bold">{fineFormatted}</DotField> บาท
                ภายในกำหนดเวลาตามหนังสือฉบับนี้
              </p>

              <div className="space-y-0.5 pl-4 text-[12.5px]">
                <div className="indent-6">
                  เพื่อความสะดวก ท่านสามารถเลือกช่องทางชำระด้วยวิธีการอย่างหนึ่งอย่างใดต่อไปนี้
                </div>
                <div>
                  (๑) ชำระค่าปรับตามจำนวนและสถานที่ระบุไว้ในใบสั่ง ณ{' '}
                  {fineCase.station.name}
                </div>
                <div>
                  (๒) ชำระค่าปรับโดยการธนาณัติ หรือตั๋วแลกเงินธนาคารทางไปรษณีย์ลงทะเบียน
                  พร้อมสำเนาใบสั่งไปยังหน่วยงานผู้ออกใบสั่ง
                </div>
                <div>
                  (๓) ชำระค่าปรับผ่านระบบธุรกรรมทางอิเล็กทรอนิกส์ (PromptPay /
                  Mobile Banking) หรือผ่านธนาคาร/หน่วยบริการชำระเงินที่กำหนด
                </div>
              </div>
            </div>

            {/* Payment Info (Left) + Officer Signature (Right) */}
            <div className="mt-3 grid grid-cols-[1.2fr_1fr] gap-4 border-t border-black/40 pt-2.5 text-[12px]">
              <div>
                <div className="text-[13.5px] font-bold">
                  ข้อมูลสำหรับการชำระเงิน
                </div>
                <div>
                  ใบสั่งเลขที่ (Ref ๑):{' '}
                  <span className="font-semibold">{toThaiDigits(ticketNo)}</span>
                </div>
                <div>
                  จำนวนค่าปรับ (Amount):{' '}
                  <span className="font-bold">{fineFormatted} บาท</span>
                </div>
                <div className="mt-1.5 font-bold">ช่องทางในการชำระค่าปรับ</div>
                <ul className="list-inside space-y-0.5 text-[11.5px]">
                  <li>๑. ชำระ ณ สถานที่ออกใบสั่ง ({fineCase.station.name})</li>
                  <li>๒. ชำระทางไปรษณีย์ลงทะเบียน</li>
                  <li>๓. ชำระผ่านธนาคารกรุงไทย / ATM / Krungthai NEXT (Ref ๑)</li>
                  <li>๔. ชำระผ่านระบบ Citizen Portal / QR PromptPay</li>
                </ul>
              </div>

              <div className="flex flex-col justify-between text-center text-[12.5px]">
                <div className="pt-3">
                  <div>
                    ลงชื่อ .......................................................
                  </div>
                  <div className="mt-1">
                    ( {fineCase.officer.rank} {fineCase.officer.fullName} )
                  </div>
                  <div className="text-[11.5px]">
                    ผู้ออกใบสั่ง / พนักงานเจ้าหน้าที่
                  </div>
                </div>
                <div className="mt-2 text-left text-[11px] leading-snug">
                  <div className="font-bold">สอบถามข้อมูลเพิ่มเติม</div>
                  <div>งานจราจร {fineCase.station.name}</div>
                  <div>*** (ขออภัยหากท่านได้ชำระค่าปรับแล้ว) ***</div>
                </div>
              </div>
            </div>
          </div>

          {/* Lower Postal Slip matching Page 7 */}
          <div className="mt-4 border-t border-dashed border-black pt-3 text-[11.5px]">
            <div className="grid grid-cols-[1.35fr_1fr] gap-3">
              <div className="space-y-2">
                <div className="flex items-start gap-2.5">
                  <img
                    src="/rtp-logo.png"
                    alt="ตราสำนักงานตำรวจแห่งชาติ"
                    className="h-12 w-12 shrink-0 object-contain grayscale"
                  />
                  <div className="leading-snug">
                    <div className="font-bold">
                      ขออภัยหากท่านได้ชำระค่าปรับแล้วก่อนหนังสือฉบับนี้มาถึงท่าน
                    </div>
                    <div className="font-bold">สำนักงานตำรวจแห่งชาติ</div>
                    <div>
                      งานจราจร {fineCase.station.name} {fullProvince}
                    </div>
                  </div>
                </div>
                <div className="pl-2 leading-[1.6]">
                  <div className="font-bold">กรุณาส่ง</div>
                  <div>ชื่อ-นามสกุล: {accusedName}</div>
                  <div>ที่อยู่: {accusedAddress}</div>
                </div>
              </div>

              <div className="rounded-lg border border-black p-2.5 text-[11px] leading-[1.5]">
                <div className="font-bold">วิธีชำระค่าปรับ</div>
                <div>๑. ชำระผ่านแอปธนาคาร / PromptPay</div>
                <div>- ระบุเลขสำนวน / เลขใบสั่ง</div>
                <div>๒. ชำระผ่านเคาน์เตอร์ธนาคารกรุงไทย / ATM</div>
                <div>๓. ชำระผ่านหน่วยงานที่ออกใบสั่ง</div>
                <div>๔. ชำระผ่านไปรษณีย์ไทย (ออนไลน์)</div>
              </div>
            </div>
          </div>
        </div>
      </SheetContainer>

      {/* ==================== หน้า ๘ (เสริม): สำเนาใบตอบรับ บริษัท ไปรษณีย์ไทย จำกัด ==================== */}
      {includeAnnexForms && (
        <SheetContainer pageNumber={nextPage()} totalPages={totalPages}>
          <div className="print-a4-frame flex flex-col">
            <h2 className="mb-8 text-center text-[22px] font-bold">
              สำเนาใบตอบรับ บริษัท ไปรษณีย์ไทย จำกัด
            </h2>

            {/* Printable Thailand Post ป. ๑๓๓ ก. Advice of Receipt Box */}
            <div className="mx-auto w-full max-w-[148mm] border-2 border-black p-5 text-[12.5px]">
              <div className="flex items-start justify-between border-b border-black pb-2">
                <div>
                  <div className="text-[16px] font-bold">ไปรษณีย์ไทย</div>
                  <div className="text-[10px] tracking-wide">THAILAND POST</div>
                </div>
                <div className="text-right">
                  <div className="text-[10.5px]">ป. ๑๓๓ ก.</div>
                  <div className="text-[14px] font-bold">
                    ใบตอบรับในประเทศ / ADVICE of receipt
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-4">
                <div className="space-y-1 border-r border-black/60 pr-3 text-[11.5px]">
                  <div className="font-semibold">
                    โปรดทำเครื่องหมาย ✓ ในช่องหน้าข้อความที่ต้องการ
                  </div>
                  <div>☐ รับรอง / Certified</div>
                  <div>☑ ลงทะเบียน / Registered</div>
                  <div>☐ ธนาณัติ / Money order</div>
                  <div>☐ รับประกัน / Insured</div>
                  <div className="mt-3 border border-dashed border-black p-3 text-center text-[11px] text-slate-600">
                    ผนึกเลขหมาย R ป.๑๗๗
                    <div className="mt-1 font-mono text-[10px] text-black">
                      ({toThaiDigits(fineCase.caseNumber)})
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between space-y-3 text-[12px]">
                  <div>
                    <div className="font-bold">
                      ชื่อและที่อยู่ของฝากส่ง / Sender&apos;s address
                    </div>
                    <div className="mt-1 border-b border-dotted border-black">
                      งานจราจร {fineCase.station.name}
                    </div>
                    <div className="mt-1 border-b border-dotted border-black">
                      {fullProvince} (รหัส {toThaiDigits(fineCase.station.code)})
                    </div>
                  </div>

                  <div>
                    <div className="font-bold">
                      ผู้รับเอกสาร / Addressee
                    </div>
                    <div className="mt-1 border-b border-dotted border-black">
                      {accusedName}
                    </div>
                    <div className="mt-1 border-b border-dotted border-black">
                      {accusedAddress}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-black pt-2 text-center text-[10.5px]">
                สำหรับแนบใบตอบรับไปรษณีย์ลงทะเบียนฉบับจริง หรือสำเนาผลการนำส่งเอกสารทางไปรษณีย์
              </div>
            </div>
          </div>
        </SheetContainer>
      )}

      {/* ==================== หน้าสุดท้าย: บัญชีสำนวนพินัย ==================== */}
      <SheetContainer pageNumber={nextPage()} totalPages={totalPages}>
        <div className="print-a4-frame flex flex-col justify-between">
          <div>
            <h2 className="mb-8 text-center text-[24px] font-bold">
              บัญชีสำนวนพินัย
            </h2>

            <ol className="space-y-4 pl-4 text-[16px] leading-[1.8]">
              <li>
                ๑. ใบปะหน้า (หนังสือนำส่งสำนวนถึงพนักงานอัยการ) จำนวน{' '}
                <DotField>๑</DotField> แผ่น
              </li>
              <li>
                ๒. รายงานสำนวนคดีพินัย (แบบ พน. ๔-๑) จำนวน{' '}
                <DotField>๒</DotField> แผ่น
              </li>
              <li>
                ๓. สำเนาใบสั่งเจ้าพนักงานจราจร จำนวน <DotField>๑</DotField> แผ่น
              </li>
              <li>
                ๔. ภาพถ่ายการกระทำผิด จำนวน{' '}
                {hasEvidences ? (
                  <>
                    <DotField>๑</DotField> แผ่น{' '}
                    <span className="text-[14px]">
                      (รวม {toThaiDigits(fineCase.evidences.length)} ภาพ)
                    </span>
                  </>
                ) : (
                  <>
                    <DotField>-</DotField> แผ่น{' '}
                    <span className="text-[14px] text-slate-600">
                      (สำนวนไม่มีภาพถ่ายแนบ)
                    </span>
                  </>
                )}
              </li>
              <li>
                ๕. ข้อมูลยานพาหนะ กรมการขนส่งทางบก จำนวน{' '}
                <DotField>.....</DotField> แผ่น
              </li>
              <li>
                ๖. ข้อมูลทะเบียนราษฎร กรมการปกครอง จำนวน{' '}
                <DotField>{includeAnnexForms ? '๑' : '.....'}</DotField> แผ่น
              </li>
              <li>
                ๗. หนังสือแจ้งการไม่ปฏิบัติตามใบสั่ง / คำสั่งปรับเป็นพินัย
                (พหน.๒-๑) จำนวน <DotField>๑</DotField> แผ่น
              </li>
              <li>
                ๘. สำเนาใบตอบรับ บริษัท ไปรษณีย์ไทย จำกัด จำนวน{' '}
                <DotField>{includeAnnexForms ? '๑' : '.....'}</DotField> แผ่น
              </li>
            </ol>
          </div>

          <div className="mt-12 border-t border-black/40 pt-3 text-[13px] text-slate-700">
            <div>
              คดีพินัยที่ {toThaiDigits(fineCase.caseNumber)} •{' '}
              {fineCase.station.name} {fullProvince}
            </div>
            <div>
              รวมเอกสารในชุดพิมพ์จำนวน {toThaiDigits(totalPages)} แผ่น •
              จัดทำเมื่อ {refDate.full}
            </div>
          </div>
        </div>
      </SheetContainer>
    </div>
  );
}
