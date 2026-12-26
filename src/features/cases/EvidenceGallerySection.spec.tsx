import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EvidenceGallerySection } from './EvidenceGallerySection';
import { FineCaseDetail } from '../../shared/types/domain';

const mockCase: FineCaseDetail = {
  id: 'case-1',
  caseNumber: 'พน.2569/10101-0001',
  ptmTicketNo: null,
  ticketType: 'ON_SITE',
  offenseCode: 'TR-101',
  offenseTitle: 'ขับรถเร็วเกินกำหนด',
  offenseLawSection: 'ม.67',
  licensePlate: 'กข 1234',
  vehicleType: 'รถยนต์',
  incidentAt: new Date().toISOString(),
  location: 'กทม.',
  fineAmount: 1000,
  status: 'DRAFT',
  explanationDueAt: null,
  paymentDueAt: null,
  prosecutorRefNo: null,
  noticeIssuedAt: null,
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
  accused: null,
  documents: [],
  evidences: [],
  payments: [],
  approvalSteps: [],
  auditLogs: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('EvidenceGallerySection', () => {
  it('renders empty state and rejects non-image files on selection', () => {
    const queryClient = new QueryClient();
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <EvidenceGallerySection fineCase={mockCase} canUpload canDelete />
      </QueryClientProvider>,
    );

    expect(
      screen.getByText('ยังไม่มีรูปภาพประกอบความผิดในสำนวนนี้'),
    ).toBeInTheDocument();

    const fileInput = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const badFile = new File(['hello'], 'malware.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(
      screen.getByText('รองรับเฉพาะไฟล์ภาพ JPEG, PNG หรือ WebP เท่านั้น'),
    ).toBeInTheDocument();
  });
});
