import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TablePagination } from './TablePagination';

describe('TablePagination', () => {
  it('renders item range, page buttons, and triggers page/pageSize callbacks', () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();

    render(
      <TablePagination
        page={2}
        totalPages={4}
        total={35}
        pageSize={10}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        itemLabel="สำนวน"
      />,
    );

    expect(screen.getByText('11–20')).toBeInTheDocument();
    expect(screen.getByText('35')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '3' }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    fireEvent.click(screen.getByRole('button', { name: 'หน้าแรก' }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    fireEvent.change(screen.getByLabelText('จำนวนรายการต่อหน้า'), {
      target: { value: '20' },
    });
    expect(onPageSizeChange).toHaveBeenCalledWith(20);
  });
});
