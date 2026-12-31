import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationBell } from './NotificationBell';

const mockApiFetch = vi.fn();

vi.mock('../shared/api/http', () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

vi.mock('../features/auth/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'user-cmd-1',
      officerCode: 'POL-4001',
      fullName: 'อนุชา เกียรติศักดิ์',
      rank: 'พ.ต.อ.',
      role: 'COMMANDER',
      stationId: 's1',
      stationName: 'สน.ปทุมวัน',
      province: 'กรุงเทพมหานคร',
    },
  }),
}));

describe('NotificationBell', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockApiFetch.mockReset();
    mockApiFetch.mockResolvedValue({
      unreadCount: 2,
      items: [
        {
          id: 'refer-case-1',
          caseId: 'case-1',
          caseNumber: 'พน.2569/10101-0003',
          title: 'อนุมัติครบ 3 ขั้น พร้อมนำส่งอัยการ (พน.2569/10101-0003)',
          description: 'ทะเบียน ณร 7721 รอลงเลขหนังสือนำส่งอัยการ',
          severity: 'HIGH',
          createdAt: '2026-12-14T15:17:00.000Z',
        },
        {
          id: 'app3-step-2',
          caseId: 'case-2',
          caseNumber: 'พน.2569/10101-0008',
          title: 'รอ ผกก. ลงนามอนุมัติ ขั้นที่ 3 (พน.2569/10101-0008)',
          description: 'ทะเบียน กข 1111 ผ่านหัวหน้างานจราจรแล้ว',
          severity: 'HIGH',
          createdAt: '2026-12-14T16:00:00.000Z',
        },
      ],
    });
  });

  it('decreases the badge count when clicking a notification item and clears at zero', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <NotificationBell />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const bellButton = screen.getByRole('button', {
      name: 'เปิดรายการแจ้งเตือน',
    });

    // Initially displays badge count 2
    await waitFor(() => {
      expect(bellButton).toHaveTextContent('2');
    });

    // Open dropdown and click first notification
    fireEvent.click(bellButton);
    fireEvent.click(
      screen.getByText(
        'อนุมัติครบ 3 ขั้น พร้อมนำส่งอัยการ (พน.2569/10101-0003)',
      ),
    );

    // Count decreases from 2 to 1 immediately
    expect(bellButton).toHaveTextContent('1');

    // Open again and click second notification
    fireEvent.click(bellButton);
    fireEvent.click(
      screen.getByText('รอ ผกก. ลงนามอนุมัติ ขั้นที่ 3 (พน.2569/10101-0008)'),
    );

    // Count drops to 0 and badge disappears
    expect(bellButton).toHaveTextContent('');
  });
});
