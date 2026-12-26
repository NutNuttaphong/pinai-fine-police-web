import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  it('renders full Thai status label by default', () => {
    render(<StatusBadge status="NOTICE_ISSUED" />);
    expect(
      screen.getByText('ออกหนังสือแจ้งข้อกล่าวหา (พหน.1)'),
    ).toBeInTheDocument();
  });

  it('renders compact Thai status label when compact is true', () => {
    render(<StatusBadge status="REFERRED_PROSECUTOR" compact />);
    expect(screen.getByText('ส่งอัยการ ม.23')).toBeInTheDocument();
  });
});
