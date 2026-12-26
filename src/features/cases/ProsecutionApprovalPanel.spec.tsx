import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  isApprovalChainComplete,
  ProsecutionApprovalPanel,
} from './ProsecutionApprovalPanel';
import { FineCaseDetail } from '../../shared/types/domain';

function buildCaseWithSteps(
  steps: FineCaseDetail['approvalSteps'],
): FineCaseDetail {
  return {
    id: 'case-app-1',
    caseNumber: 'พน.2569/10101-0003',
    ptmTicketNo: 'PTM-123',
    ticketType: 'POSTAL_CAMERA',
    offenseCode: 'TR-105',
    offenseTitle: 'ฝ่าฝืนสัญญาณไฟแดง',
    offenseLawSection: 'ม.22(2)',
    licensePlate: 'ฌร 7721',
    vehicleType: 'รถกระบะ',
    incidentAt: new Date().toISOString(),
    location: 'แยกปทุมวัน',
    fineAmount: 2000,
    status: 'PENDING_PROSECUTION_APPROVAL',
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
    approvalSteps: steps,
    auditLogs: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

describe('ProsecutionApprovalPanel', () => {
  it('locks referral and shows decision buttons only to the active tier role', () => {
    const pendingStep2Case = buildCaseWithSteps([
      {
        id: 'st-1',
        round: 1,
        stepOrder: 1,
        requiredRole: 'OFFICER',
        stepTitle: 'ลำดับที่ 1: เสนอสำนวน',
        status: 'APPROVED',
        comment: 'ครบถ้วน',
        decidedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        decidedBy: {
          id: 'u1',
          rank: 'ร.ต.อ.',
          fullName: 'สมชาย',
          officerCode: 'POL-1001',
        },
      },
      {
        id: 'st-2',
        round: 1,
        stepOrder: 2,
        requiredRole: 'SUPERVISOR',
        stepTitle: 'ลำดับที่ 2: หัวหน้างานจราจร',
        status: 'PENDING',
        comment: null,
        decidedAt: null,
        createdAt: new Date().toISOString(),
        decidedBy: null,
      },
      {
        id: 'st-3',
        round: 1,
        stepOrder: 3,
        requiredRole: 'COMMANDER',
        stepTitle: 'ลำดับที่ 3: ผกก.สถานี',
        status: 'WAITING',
        comment: null,
        decidedAt: null,
        createdAt: new Date().toISOString(),
        decidedBy: null,
      },
    ]);

    expect(isApprovalChainComplete(pendingStep2Case.approvalSteps)).toBe(false);

    const queryClient = new QueryClient();
    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <ProsecutionApprovalPanel
          fineCase={pendingStep2Case}
          currentUserRole="SUPERVISOR"
          onOpenReferModal={vi.fn()}
        />
      </QueryClientProvider>,
    );

    expect(
      screen.getByText('ยังไม่สามารถส่งอัยการได้ (รอการอนุมัติตามลำดับ)'),
    ).toBeInTheDocument();
    expect(screen.getByText('อนุมัติขั้นนี้')).toBeInTheDocument();

    // OFFICER should not see approve button for Step 2
    rerender(
      <QueryClientProvider client={queryClient}>
        <ProsecutionApprovalPanel
          fineCase={pendingStep2Case}
          currentUserRole="OFFICER"
          onOpenReferModal={vi.fn()}
        />
      </QueryClientProvider>,
    );
    expect(screen.queryByText('อนุมัติขั้นนี้')).not.toBeInTheDocument();
  });

  it('unlocks prosecutor referral button once all 3 steps are approved', () => {
    const approvedCase = buildCaseWithSteps([
      {
        id: 'st-1',
        round: 1,
        stepOrder: 1,
        requiredRole: 'OFFICER',
        stepTitle: 'ลำดับที่ 1',
        status: 'APPROVED',
        comment: null,
        decidedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        decidedBy: null,
      },
      {
        id: 'st-2',
        round: 1,
        stepOrder: 2,
        requiredRole: 'SUPERVISOR',
        stepTitle: 'ลำดับที่ 2',
        status: 'APPROVED',
        comment: null,
        decidedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        decidedBy: null,
      },
      {
        id: 'st-3',
        round: 1,
        stepOrder: 3,
        requiredRole: 'COMMANDER',
        stepTitle: 'ลำดับที่ 3',
        status: 'APPROVED',
        comment: null,
        decidedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        decidedBy: null,
      },
    ]);

    expect(isApprovalChainComplete(approvedCase.approvalSteps)).toBe(true);

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <ProsecutionApprovalPanel
          fineCase={approvedCase}
          currentUserRole="COMMANDER"
          onOpenReferModal={vi.fn()}
        />
      </QueryClientProvider>,
    );

    expect(
      screen.getByText('อนุมัติครบแล้ว — นำส่งสำนวนอัยการ (ม.23)'),
    ).toBeInTheDocument();
  });
});
