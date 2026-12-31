import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ToastProvider, useToast } from './ToastContext';

function ToastTrigger({ onAction }: { onAction: () => void }) {
  const { showToast } = useToast();
  return (
    <button
      type="button"
      onClick={() =>
        showToast({
          type: 'success',
          title: 'ออก พหน.1 สำเร็จ',
          description: 'พร้อมพิมพ์เอกสารทันที',
          action: { label: 'เปิดพิมพ์เอกสาร', onClick: onAction },
        })
      }
    >
      แจ้งเตือน
    </button>
  );
}

describe('ToastContext', () => {
  it('renders toast notifications and executes optional action button', () => {
    const onAction = vi.fn();
    render(
      <ToastProvider>
        <ToastTrigger onAction={onAction} />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByText('แจ้งเตือน'));
    expect(screen.getByText('ออก พหน.1 สำเร็จ')).toBeInTheDocument();
    expect(screen.getByText('พร้อมพิมพ์เอกสารทันที')).toBeInTheDocument();

    fireEvent.click(screen.getByText('เปิดพิมพ์เอกสาร'));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('ออก พหน.1 สำเร็จ')).not.toBeInTheDocument();
  });
});
