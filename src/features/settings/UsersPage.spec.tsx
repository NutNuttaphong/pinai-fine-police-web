import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UsersPage } from './UsersPage';
import { UserProfile } from '../../shared/types/domain';

let mockCurrentUser: UserProfile = {
  id: 'admin-1',
  officerCode: 'ADMIN-0001',
  fullName: 'ผู้ดูแลระบบกลาง',
  rank: 'พ.ต.อ.',
  role: 'ADMIN',
  stationId: 'st-1',
  stationName: 'สน.ปทุมวัน',
  province: 'กทม.',
};

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({
    user: mockCurrentUser,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('../../shared/api/http', () => ({
  apiFetch: vi.fn(async (path: string) => {
    if (path.startsWith('/users/stations')) {
      return [
        { id: 'st-1', code: 'STN-10101', name: 'สน.ปทุมวัน', province: 'กทม.' },
      ];
    }
    return [
      {
        id: 'admin-1',
        officerCode: 'ADMIN-0001',
        rank: 'พ.ต.อ.',
        fullName: 'ผู้ดูแลระบบกลาง',
        role: 'ADMIN',
        isActive: true,
        station: {
          id: 'st-1',
          code: 'STN-10101',
          name: 'สน.ปทุมวัน',
          province: 'กทม.',
        },
        createdAt: new Date().toISOString(),
      },
      {
        id: 'off-1',
        officerCode: 'POL-1001',
        rank: 'ร.ต.อ.',
        fullName: 'สมชาย ใจซื่อ',
        role: 'OFFICER',
        isActive: true,
        station: {
          id: 'st-1',
          code: 'STN-10101',
          name: 'สน.ปทุมวัน',
          province: 'กทม.',
        },
        createdAt: new Date().toISOString(),
      },
    ];
  }),
}));

describe('UsersPage (Admin CRUD vs Read-only)', () => {
  it('shows CRUD controls for central ADMIN', async () => {
    mockCurrentUser = { ...mockCurrentUser, role: 'ADMIN' };
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <UsersPage />
      </QueryClientProvider>,
    );

    expect(screen.getByText('เพิ่มเจ้าหน้าที่ใหม่')).toBeInTheDocument();
    expect(await screen.findByText('POL-1001')).toBeInTheDocument();
    expect(screen.getAllByText('แก้ไข')).toHaveLength(2);
    // Self row (admin-1) hides delete & suspend buttons; only other user (off-1) shows 1 delete button
    expect(screen.getAllByText('ลบ')).toHaveLength(1);
    expect(screen.getAllByText('ระงับ')).toHaveLength(1);
  });

  it('hides CRUD controls for non-admin SUPERVISOR', async () => {
    mockCurrentUser = {
      ...mockCurrentUser,
      id: 'sup-1',
      officerCode: 'POL-2001',
      role: 'SUPERVISOR',
    };
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <UsersPage />
      </QueryClientProvider>,
    );

    expect(screen.queryByText('เพิ่มเจ้าหน้าที่ใหม่')).not.toBeInTheDocument();
    expect(await screen.findByText('POL-1001')).toBeInTheDocument();
    expect(screen.queryByText('ลบ')).not.toBeInTheDocument();
  });
});
