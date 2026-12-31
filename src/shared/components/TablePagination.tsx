import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

interface TablePaginationProps {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
}

function buildPageNumbers(
  current: number,
  totalPages: number,
): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

export function TablePagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50],
  itemLabel = 'รายการ',
}: TablePaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, total);
  const pageNumbers = buildPageNumbers(safePage, safeTotalPages);

  return (
    <div className="flex flex-col justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center">
      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular-nums">
          {total === 0 ? (
            `แสดง 0 ${itemLabel}`
          ) : (
            <>
              แสดง <strong className="text-slate-900">{from}–{to}</strong>{' '}
              จากทั้งหมด <strong className="text-slate-900">{total}</strong>{' '}
              {itemLabel}
            </>
          )}
        </span>

        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-slate-500">
            <span>แสดง</span>
            <select
              aria-label="จำนวนรายการต่อหน้า"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-police-900 focus:outline-none"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span>ต่อหน้า</span>
          </label>
        )}
      </div>

      <nav
        aria-label="เปลี่ยนหน้าตาราง"
        className="flex flex-wrap items-center gap-1"
      >
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(1)}
          aria-label="หน้าแรก"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:border-police-900 hover:text-police-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="หน้าก่อนหน้า"
          className="inline-flex h-7 items-center gap-0.5 rounded-md border border-slate-200 bg-white px-2 font-medium text-slate-700 transition hover:border-police-900 hover:text-police-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">ก่อนหน้า</span>
        </button>

        {pageNumbers.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="inline-flex h-7 w-6 items-center justify-center text-slate-400"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === safePage ? 'page' : undefined}
              className={`inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 font-semibold tabular-nums transition ${
                entry === safePage
                  ? 'bg-police-900 text-white shadow-2xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-police-900 hover:text-police-900'
              }`}
            >
              {entry}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={safePage >= safeTotalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="หน้าถัดไป"
          className="inline-flex h-7 items-center gap-0.5 rounded-md border border-slate-200 bg-white px-2 font-medium text-slate-700 transition hover:border-police-900 hover:text-police-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="hidden sm:inline">ถัดไป</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={safePage >= safeTotalPages}
          onClick={() => onPageChange(safeTotalPages)}
          aria-label="หน้าสุดท้าย"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:border-police-900 hover:text-police-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronsRight className="h-3.5 w-3.5" />
        </button>
      </nav>
    </div>
  );
}
