import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { LoginPage } from './LoginPage';
import { AuthProvider } from './AuthContext';

vi.mock('../../shared/api/http', async () => {
  const actual = await vi.importActual('../../shared/api/http');
  return {
    ...actual,
    getStoredToken: () => null,
    refreshAccessToken: async () => null,
  };
});

describe('LoginPage', () => {
  it('renders Pinai Fine Police branding and fills officer code from quick demo buttons', async () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Pinai Fine Police/i)).toBeInTheDocument();
      expect(screen.getByText('ระบบสำนวนพินัยจราจร')).toBeInTheDocument();
      expect(screen.getByText('สำนักงานตำรวจแห่งชาติ')).toBeInTheDocument();
    });
    const input = screen.getByLabelText(
      'รหัสเจ้าหน้าที่ (Officer Code)',
    ) as HTMLInputElement;
    expect(input.value).toBe('POL-2001');

    fireEvent.click(screen.getByText(/พนักงานเจ้าหน้าที่/));
    expect(input.value).toBe('POL-1001');
  });
});
