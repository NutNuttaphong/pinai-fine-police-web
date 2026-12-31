import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { CaseDocument, FineCaseDetail } from '../../shared/types/domain';

vi.mock('../cases/AuthenticatedEvidenceImage', () => ({
  AuthenticatedEvidenceImage: ({ alt }: { alt: string }) => (
    <img src="blob:mock-evidence" alt={alt} />
  ),
}));

const sampleCase: FineCaseDetail = {
  id: 'case-doc-1',
  caseNumber: 'พน.2569/10101-0001',
  ptmTicketNo: 'PTM-1001',
  ticketType: 'POSTAL_CAMERA',
  offenseCode: 'TR-101',
  offenseTitle: 'ขับรถเร็วเกินกว่าอัตราที่กฎหมายกำหนด',
  offenseLawSection: 'พ.ร.บ.จราจรทางบก พ.ศ. 2522 มาตรา 67 วรรคหนึ่ง',
  licensePlate: 'กข 4829 กรุงเทพมหานคร',
  vehicleType: 'รถยนต์นั่งส่วนบุคคล',
  incidentAt: new Date().toISOString(),
  location: 'ถนนพระรามที่ 1 กทม.',
  fineAmount: 1000,
  status: 'NOTICE_ISSUED',
  explanationDueAt: new Date().toISOString(),
  paymentDueAt: null,
  prosecutorRefNo: null,
  noticeIssuedAt: new Date().toISOString(),
  explanationText: null,
  explanationAt: null,
  orderIssuedAt: null,
  dismissReason: null,
  installmentRequestNote: null,
  revisionReason: null,
  revisionReturnedAt: null,
  revisionPreviousStatus: null,
  revisionReturnedBy: null,
  prosecutorNotes: null,
  referredAt: null,
  station: { id: 's1', code: 'STN-1', name: 'สน.ปทุมวัน', province: 'กทม.' },
  officer: { id: 'u1', officerCode: 'POL-1001', rank: 'ร.ต.อ.', fullName: 'สมชาย' },
  accused: {
    id: 'a1',
    nationalIdMasked: '1-xxxx-xxxxx-56-7',
    fullName: 'นายธนากร สุขสวัสดิ์',
    address: '88 ถนนพญาไท กทม.',
    phone: '081-234-5678',
  },
  documents: [],
  evidences: [
    {
      id: 'ev-1',
      fileName: 'uuid-1.png',
      originalName: 'speed-cam.png',
      mimeType: 'image/png',
      fileSize: 20480,
      caption: 'ภาพจากกล้องตรวจจับความเร็ว 128 กม./ชม.',
      capturedAt: '2026-12-14T02:15:00.000Z',
      uploadedAt: new Date().toISOString(),
      uploadedBy: {
        id: 'u1',
        rank: 'ร.ต.อ.',
        fullName: 'สมชาย',
        officerCode: 'POL-1001',
      },
    },
    {
      id: 'ev-2',
      fileName: 'uuid-2.jpg',
      originalName: 'images.jpg',
      mimeType: 'image/jpeg',
      fileSize: 15000,
      caption: null,
      capturedAt: null,
      uploadedAt: new Date().toISOString(),
      uploadedBy: {
        id: 'u1',
        rank: 'ร.ต.อ.',
        fullName: 'สมชาย',
        officerCode: 'POL-1001',
      },
    },
  ],
  payments: [],
  approvalSteps: [],
  auditLogs: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const sampleDoc: CaseDocument = {
  id: 'doc-1',
  docType: 'PHN_1',
  docNumber: 'พหน.1-2569-10101-0001',
  version: 2,
  verificationCode: 'PFP-TEST-1234-ABCD',
  payloadJson: '{}',
  issuedAt: new Date().toISOString(),
  issuedBy: {
    id: 'u1',
    rank: 'ร.ต.อ.',
    fullName: 'สมชาย',
    officerCode: 'POL-1001',
  },
};

describe('DocumentPreviewModal', () => {
  it('displays offense evidence photos with numbered captions inside the legal document preview', () => {
    render(
      <DocumentPreviewModal
        open
        onClose={vi.fn()}
        fineCase={sampleCase}
        doc={sampleDoc}
      />,
    );

    expect(
      screen.getByText(
        /ภาพถ่ายพยานหลักฐานประกอบการกระทำความผิด \(จำนวน ๒ ภาพ\)/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText('ภาพจากกล้องตรวจจับความเร็ว 128 กม./ชม.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('ภาพที่ ๑: ภาพจากกล้องตรวจจับความเร็ว ๑๒๘ กม./ชม.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/จับภาพเมื่อ/)).toBeInTheDocument();
    expect(screen.getByText('ภาพที่ ๒')).toBeInTheDocument();
    expect(screen.queryByText(/images\.jpg/)).not.toBeInTheDocument();
    expect(screen.getByText(/PFP-TEST-1234-ABCD/)).toBeInTheDocument();
    // PHN_1 renders as official single-sheet Notice of Allegation (without prosecution referral pages)
    expect(screen.getByText('แบบ พหน.๑')).toBeInTheDocument();
    expect(
      screen.getByText('หนังสือแจ้งข้อกล่าวหา (พหน.๑)'),
    ).toBeInTheDocument();
    expect(screen.queryByText('บัญชีสำนวนพินัย')).not.toBeInTheDocument();
  });

  it('reads immutable snapshot values from doc.payloadJson instead of mutable live case fields (POT-01)', () => {
    const historicalDoc: CaseDocument = {
      ...sampleDoc,
      docType: 'PHN_2_1',
      version: 1,
      payloadJson: JSON.stringify({
        fineAmount: 500,
        licensePlate: 'กข 1111 เดิม',
        location: 'ถนนเดิม ฉบับที่ 1',
        offenseTitle: 'ฐานความผิดฉบับที่ 1',
      }),
    };

    render(
      <DocumentPreviewModal
        open
        onClose={vi.fn()}
        fineCase={{ ...sampleCase, fineAmount: 2000, licensePlate: 'กข 9999 ใหม่' }}
        doc={historicalDoc}
      />,
    );

    expect(screen.getAllByText(/๕๐๐\.๐๐/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/กข ๑๑๑๑ เดิม/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/กข ๙๙๙๙ ใหม่/)).not.toBeInTheDocument();
  });

  it('renders PROSECUTION_SUMMARY addressed to the prosecutor with ref no and notes (POT-02)', () => {
    const prosecutionDoc: CaseDocument = {
      ...sampleDoc,
      docType: 'PROSECUTION_SUMMARY',
      docNumber: 'อส-2569-10101-0001',
      version: 1,
      payloadJson: JSON.stringify({
        prosecutorRefNo: 'อส.2569/10101-0099',
        prosecutorNotes: 'ไม่ชำระค่าปรับภายใน 30 วัน ส่งอัยการฟ้องศาลตาม ม.23',
        referredAt: '2026-12-20T09:00:00.000Z',
        fineAmount: 2000,
      }),
    };

    render(
      <DocumentPreviewModal
        open
        onClose={vi.fn()}
        fineCase={sampleCase}
        doc={prosecutionDoc}
      />,
    );

    expect(
      screen.getByText('พนักงานอัยการผู้มีอำนาจดำเนินคดี'),
    ).toBeInTheDocument();
    expect(screen.getAllByText('อส.๒๕๖๙/๑๐๑๐๑-๐๐๙๙').length).toBeGreaterThan(0);
    expect(
      screen.getByText('ไม่ชำระค่าปรับภายใน ๓๐ วัน ส่งอัยการฟ้องศาลตาม ม.๒๓'),
    ).toBeInTheDocument();

    // Verify all 9 official Royal Thai Police dossier sections
    expect(screen.getByText('พน. ๔-๑')).toBeInTheDocument();
    expect(screen.getByText('รายละเอียดสำนวนคดีพินัย')).toBeInTheDocument();
    expect(screen.getByText('สำเนาใบสั่งเจ้าพนักงานจราจร')).toBeInTheDocument();
    expect(screen.getByText('ภาพถ่ายการกระทำผิด')).toBeInTheDocument();
    expect(
      screen.getByText('ข้อมูลทะเบียนราษฎรกรมการปกครอง'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('หนังสือแจ้งการไม่ปฏิบัติตามใบสั่ง'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('สำเนาใบตอบรับ บริษัท ไปรษณีย์ไทย จำกัด'),
    ).toBeInTheDocument();
    expect(screen.getByText('บัญชีสำนวนพินัย')).toBeInTheDocument();
    expect(screen.getByText(/๙ หน้า A4/)).toBeInTheDocument();

    // Toggling annex forms switches from 9 pages to 7 pages
    const annexCheckbox = screen.getByRole('checkbox');
    fireEvent.click(annexCheckbox);
    expect(screen.getByText(/๗ หน้า A4/)).toBeInTheDocument();
    expect(
      screen.queryByText('ข้อมูลทะเบียนราษฎรกรมการปกครอง'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('สำเนาใบตอบรับ บริษัท ไปรษณีย์ไทย จำกัด'),
    ).not.toBeInTheDocument();
  });

  it('gracefully supports cases with zero attached evidence photos in both PHN_1 and PROSECUTION_SUMMARY', () => {
    const noPhotoCase: FineCaseDetail = {
      ...sampleCase,
      evidences: [],
    };
    const prosecutionDoc: CaseDocument = {
      ...sampleDoc,
      docType: 'PROSECUTION_SUMMARY',
      docNumber: 'อส-2569-10101-0002',
      version: 1,
      payloadJson: JSON.stringify({
        prosecutorRefNo: 'อส.2569/10101-0100',
        prosecutorNotes: 'ใบสั่งซึ่งหน้า ไม่มีภาพถ่ายแนบ',
      }),
    };

    render(
      <DocumentPreviewModal
        open
        onClose={vi.fn()}
        fineCase={noPhotoCase}
        doc={prosecutionDoc}
      />,
    );

    // Omits the blank photo sheet (8 pages instead of 9) and notes no photos in TOC
    expect(screen.getByText(/๘ หน้า A4/)).toBeInTheDocument();
    expect(screen.getByText('(สำนวนไม่มีภาพถ่ายแนบ)')).toBeInTheDocument();
    expect(
      screen.queryByText('ไม่มีภาพถ่ายพยานหลักฐานแนบในสำนวนนี้'),
    ).not.toBeInTheDocument();
  });
});
