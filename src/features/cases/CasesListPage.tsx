import { ChangeEvent, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Camera,
  ChevronRight,
  Download,
  FileSpreadsheet,
  PlusCircle,
  RotateCcw,
  Search,
  Send,
  Upload,
} from 'lucide-react';
import { apiFetch, downloadAuthenticatedFile } from '../../shared/api/http';
import {
  CaseStatus,
  PaginatedCasesResponse,
} from '../../shared/types/domain';
import { CASE_STATUS_META } from '../../shared/constants/domain';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { TablePagination } from '../../shared/components/TablePagination';
import { Modal } from '../../shared/components/Modal';
import { useToast } from '../../shared/components/ToastContext';
import { useDebounce } from '../../shared/hooks/useDebounce';
import { formatCurrency, formatThaiDate } from '../../shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { hasPermission } from '../../shared/constants/permissions';

const STATUS_FILTERS: Array<{ value: '' | CaseStatus; label: string }> = [
  { value: '', label: 'ทั้งหมด' },
  { value: 'DRAFT', label: 'ร่างสำนวน' },
  { value: 'NOTICE_ISSUED', label: 'แจ้งข้อกล่าวหา (พหน.1)' },
  { value: 'EXPLANATION_RECEIVED', label: 'รับคำชี้แจง' },
  { value: 'RETURNED_FOR_REVISION', label: 'ส่งกลับเพื่อแก้ไข' },
  { value: 'ORDER_ISSUED', label: 'ออกคำสั่งปรับ (พหน.2-1)' },
  { value: 'INSTALLMENT_ACTIVE', label: 'ผ่อนชำระ' },
  { value: 'PENDING_PROSECUTION_APPROVAL', label: 'รออนุมัติส่งอัยการ' },
  { value: 'PAID_CLOSED', label: 'ชำระครบแล้ว' },
  { value: 'DISMISSED', label: 'ยุติเรื่อง' },
  { value: 'CANCELLED', label: 'ยกเลิกสำนวนร่าง' },
  { value: 'REFERRED_PROSECUTOR', label: 'ส่งอัยการ ม.23' },
];

const QUICK_CHIPS: Array<{ value: '' | CaseStatus; label: string }> = [
  { value: '', label: 'ทั้งหมด' },
  { value: 'DRAFT', label: 'ร่างสำนวน' },
  { value: 'RETURNED_FOR_REVISION', label: 'ส่งกลับแก้ไข' },
  { value: 'EXPLANATION_RECEIVED', label: 'รับคำชี้แจง' },
  { value: 'ORDER_ISSUED', label: 'ออก พหน.2-1' },
  { value: 'INSTALLMENT_ACTIVE', label: 'ผ่อนชำระ' },
  { value: 'PENDING_PROSECUTION_APPROVAL', label: 'รออนุมัติส่งอัยการ' },
];

interface ParsedImportRow {
  ptmTicketNo?: string;
  ticketType?: string;
  offenseCode?: string;
  licensePlate?: string;
  vehicleType?: string;
  incidentAt?: string;
  location?: string;
  fineAmount?: number;
  accusedNationalId?: string;
  accusedFullName?: string;
  accusedAddress?: string;
  accusedPhone?: string;
}

interface BatchImportResult {
  createdCount: number;
  failedCount: number;
  createdCases: Array<{ id: string; caseNumber: string; licensePlate: string }>;
  errors: Array<{ rowIndex: number; licensePlate: string; message: string }>;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parsePtmCsv(text: string): ParsedImportRow[] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = parseCsvLine(line);
    const map: Record<string, string> = {};
    headers.forEach((h, idx) => {
      map[h] = cols[idx] ?? '';
    });
    const fineVal = Number(map.fineAmount);
    return {
      ptmTicketNo: map.ptmTicketNo || undefined,
      ticketType: map.ticketType || 'POSTAL_CAMERA',
      offenseCode: map.offenseCode || undefined,
      licensePlate: map.licensePlate || undefined,
      vehicleType: map.vehicleType || undefined,
      incidentAt: map.incidentAt || undefined,
      location: map.location || undefined,
      fineAmount: Number.isFinite(fineVal) && fineVal > 0 ? fineVal : undefined,
      accusedNationalId: map.accusedNationalId || undefined,
      accusedFullName: map.accusedFullName || undefined,
      accusedAddress: map.accusedAddress || undefined,
      accusedPhone: map.accusedPhone || undefined,
    };
  });
}

export function CasesListPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get('search') ?? '';
  const status = (searchParams.get('status') ?? '') as '' | CaseStatus;
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const rawLimit = Number(searchParams.get('limit') ?? '10') || 10;
  const limit = [5, 10, 20, 50].includes(rawLimit) ? rawLimit : 10;

  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebounce(searchInput.trim(), 300);

  // Sync external URL search changes (e.g. Topbar Global Quick Search)
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // Push debounced search into URL params
  useEffect(() => {
    if (debouncedSearch === urlSearch) return;
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch) {
      next.set('search', debouncedSearch);
    } else {
      next.delete('search');
    }
    next.set('page', '1');
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, urlSearch, searchParams, setSearchParams]);

  const setStatus = (nextStatus: '' | CaseStatus) => {
    const next = new URLSearchParams(searchParams);
    if (nextStatus) {
      next.set('status', nextStatus);
    } else {
      next.delete('status');
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const setPage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(Math.max(1, nextPage)));
    setSearchParams(next);
  };

  const setLimit = (nextLimit: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('limit', String(nextLimit));
    next.set('page', '1');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchInput('');
    const next = new URLSearchParams();
    if (limit !== 10) next.set('limit', String(limit));
    setSearchParams(next);
  };

  const installmentPendingOnly =
    searchParams.get('installmentPending') === 'true';

  const queryParams = new URLSearchParams();
  if (debouncedSearch) queryParams.set('search', debouncedSearch);
  if (status) queryParams.set('status', status);
  if (installmentPendingOnly) queryParams.set('installmentPending', 'true');
  queryParams.set('page', String(page));
  queryParams.set('limit', String(limit));

  const { data, isLoading, isFetching } = useQuery({
    queryKey: [
      'cases',
      debouncedSearch,
      status,
      installmentPendingOnly,
      page,
      limit,
    ],
    queryFn: () =>
      apiFetch<PaginatedCasesResponse>(`/cases?${queryParams.toString()}`),
    placeholderData: (prev) => prev,
  });

  // Batch Issue PHN.1 state (Track I)
  const canCreate = hasPermission(user?.role, 'CASE_CREATE');
  const canIssueNotice = hasPermission(user?.role, 'NOTICE_ISSUE');
  const canExportCsv = hasPermission(user?.role, 'REPORT_VIEW');
  const [selectedDraftIds, setSelectedDraftIds] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);

  // Batch CSV Import state (Track I)
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importRows, setImportRows] = useState<ParsedImportRow[]>([]);
  const [importFileName, setImportFileName] = useState('');
  const [importResult, setImportResult] = useState<BatchImportResult | null>(
    null,
  );
  const [importError, setImportError] = useState<string | null>(null);

  const visibleDraftIds =
    data?.items.filter((i) => i.status === 'DRAFT').map((i) => i.id) ?? [];

  useEffect(() => {
    setSelectedDraftIds((prev) =>
      prev.filter((id) => visibleDraftIds.includes(id)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.items]);

  const batchIssueMutation = useMutation({
    mutationFn: (caseIds: string[]) =>
      apiFetch<{
        succeededCount: number;
        failedCount: number;
        failed?: Array<{ id: string; reason: string }>;
      }>('/cases/batch/issue-notice', {
        method: 'POST',
        body: JSON.stringify({ caseIds, explanationDays: 30 }),
      }),
    onSuccess: (res) => {
      setSelectedDraftIds([]);
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      const firstFailReason = res.failed?.[0]?.reason;
      showToast({
        type: res.failedCount > 0 ? 'info' : 'success',
        title: `ออก พหน.1 แบบกลุ่มสำเร็จ ${res.succeededCount} สำนวน`,
        description:
          res.failedCount > 0
            ? `ไม่สามารถออกได้ ${res.failedCount} สำนวน${firstFailReason ? ` (${firstFailReason})` : ''}`
            : 'สร้างหนังสือแจ้งข้อกล่าวหาพร้อมรหัส QR ครบทุกรายการแล้ว',
      });
    },
    onError: (err) => {
      showToast({
        type: 'error',
        title: 'ออก พหน.1 แบบกลุ่มไม่สำเร็จ',
        description:
          err instanceof Error ? err.message : 'กรุณาลองใหม่อีกครั้ง',
      });
    },
  });

  const batchImportMutation = useMutation({
    mutationFn: (rows: ParsedImportRow[]) =>
      apiFetch<BatchImportResult>('/cases/batch/import', {
        method: 'POST',
        body: JSON.stringify({ rows }),
      }),
    onSuccess: (res) => {
      setImportResult(res);
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      showToast({
        type: res.failedCount > 0 ? 'info' : 'success',
        title: `นำเข้าร่างสำนวนสำเร็จ ${res.createdCount} รายการ`,
        description:
          res.failedCount > 0
            ? `พบแถวที่ข้อมูลไม่สมบูรณ์ ${res.failedCount} แถว`
            : undefined,
      });
    },
    onError: (err) => {
      setImportError(
        err instanceof Error ? err.message : 'นำเข้าข้อมูล CSV ไม่สำเร็จ',
      );
    },
  });

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const exportParams = new URLSearchParams();
      if (debouncedSearch) exportParams.set('search', debouncedSearch);
      if (status) exportParams.set('status', status);
      const qs = exportParams.toString();
      await downloadAuthenticatedFile(
        qs ? `/cases/export?${qs}` : '/cases/export',
        `pinai-cases-${new Date().toISOString().slice(0, 10)}.csv`,
      );
      showToast({
        type: 'success',
        title: 'ส่งออกทะเบียนสำนวน CSV เรียบร้อยแล้ว',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'ส่งออก CSV ไม่สำเร็จ',
        description:
          err instanceof Error ? err.message : 'กรุณาลองใหม่อีกครั้ง',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadCsvTemplate = () => {
    const sample = [
      'ptmTicketNo,ticketType,offenseCode,licensePlate,vehicleType,incidentAt,location,fineAmount,accusedNationalId,accusedFullName,accusedAddress,accusedPhone',
      'PTM-6900990001,POSTAL_CAMERA,TR-101,กข 1234 กรุงเทพมหานคร,รถยนต์นั่งส่วนบุคคล,2026-12-20T09:30:00.000Z,ถนนพระรามที่ 1 เขตปทุมวัน กทม.,1000,1100701234567,นายสมชาย ตัวอย่าง,123 ถนนพญาไท กทม. 10400,081-234-5678',
    ].join('\r\n');
    const blob = new Blob([`\uFEFF${sample}`], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pinai-ptm-import-template.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportResult(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    const text = await file.text();
    const parsed = parsePtmCsv(text);
    if (parsed.length === 0) {
      setImportRows([]);
      setImportError(
        'ไม่พบแถวข้อมูลในไฟล์ CSV กรุณาใช้ไฟล์รูปแบบเดียวกับ Template ตัวอย่าง',
      );
      return;
    }
    if (parsed.length > 100) {
      setImportRows(parsed.slice(0, 100));
      setImportError(
        `ไฟล์มี ${parsed.length} แถว ระบบจะนำเข้าสูงสุด 100 แถวแรกต่อครั้ง`,
      );
      return;
    }
    setImportRows(parsed);
  };

  const hasActiveFilter = Boolean(
    searchInput.trim() || status || installmentPendingOnly,
  );
  const allVisibleDraftsSelected =
    visibleDraftIds.length > 0 &&
    visibleDraftIds.every((id) => selectedDraftIds.includes(id));

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="h-11 w-1.5 shrink-0 bg-police-900" />
          <div>
            <h1 className="text-xl font-bold text-black sm:text-2xl">
              ทะเบียนสำนวนพินัยจราจร
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              ค้นหาและจัดการสำนวนทั้งหมดภายในขอบเขตอำนาจหน้าที่ (เลขบัตรประชาชนถูกปกปิดตาม PDPA)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canExportCsv && (
            <button
              type="button"
              disabled={exporting || isLoading}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-police-950 shadow-2xs transition hover:border-police-900 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {exporting ? 'กำลังส่งออก...' : 'ส่งออก CSV'}
            </button>
          )}

          {canCreate && (
            <>
              <button
                type="button"
                onClick={() => {
                  setImportRows([]);
                  setImportFileName('');
                  setImportResult(null);
                  setImportError(null);
                  setImportModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-police-900/30 bg-white px-3.5 py-2 text-xs font-semibold text-police-900 shadow-2xs transition hover:border-police-900 hover:bg-slate-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                นำเข้า CSV (PTM)
              </button>
              <Link
                to="/cases/new"
                className="inline-flex items-center justify-center gap-2 rounded-[6px] bg-crimson-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-crimson-700"
              >
                <PlusCircle className="h-4 w-4" />
                สร้างสำนวนใหม่
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Filter Bar + Quick Status Chips */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="ค้นหาเลขสำนวน, เลขใบสั่ง PTM, ทะเบียนรถ, ชื่อผู้ถูกกล่าวหา..."
              className="w-full rounded-[5px] border border-slate-300 py-2 pr-4 pl-10 text-sm focus:border-police-900 focus:ring-2 focus:ring-police-900/15 focus:outline-none"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as '' | CaseStatus)}
            aria-label="กรองตามสถานะสำนวน"
            className="rounded-[5px] border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-police-900 focus:outline-none"
          >
            {STATUS_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                สถานะ: {opt.label}
              </option>
            ))}
          </select>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1 rounded-[5px] border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ล้างตัวกรอง
            </button>
          )}
        </div>

        {/* One-click quick filter pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_CHIPS.map((chip) => {
            const active = status === chip.value;
            return (
              <button
                key={chip.value || 'ALL'}
                type="button"
                onClick={() => setStatus(chip.value)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'border-police-900 bg-police-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-police-900 hover:text-police-900'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Batch Issue PHN.1 Action Bar */}
      {canIssueNotice && selectedDraftIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-police-900/30 bg-police-950 px-5 py-3 text-white shadow-sm">
          <div className="text-xs font-medium">
            เลือกร่างสำนวนแล้ว <strong>{selectedDraftIds.length}</strong>{' '}
            สำนวน — พร้อมออกหนังสือแจ้งข้อกล่าวหา พหน.1 (กำหนดชี้แจง 30 วัน) พร้อมกัน
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDraftIds([])}
              className="rounded-[5px] border border-white/25 px-3 py-1.5 text-xs hover:bg-white/10"
            >
              ยกเลิกการเลือก
            </button>
            <button
              type="button"
              disabled={batchIssueMutation.isPending}
              onClick={() => batchIssueMutation.mutate(selectedDraftIds)}
              className="inline-flex items-center gap-1.5 rounded-[5px] bg-crimson-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-crimson-700 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {batchIssueMutation.isPending
                ? 'กำลังออก พหน.1...'
                : `ออก พหน.1 พร้อมกัน (${selectedDraftIds.length})`}
            </button>
          </div>
        </div>
      )}

      {/* Structured Enterprise Table List with Full Pagination */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div
          className={`overflow-x-auto transition-opacity ${
            isFetching && !isLoading ? 'opacity-70' : 'opacity-100'
          }`}
        >
          <table className="w-full min-w-[980px] border-collapse text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-100/90 text-[11px] font-semibold tracking-wide text-slate-600">
              <tr>
                {canIssueNotice && visibleDraftIds.length > 0 && (
                  <th className="w-10 px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      aria-label="เลือกร่างสำนวนทั้งหมดในหน้านี้"
                      checked={allVisibleDraftsSelected}
                      onChange={(e) =>
                        setSelectedDraftIds(
                          e.target.checked ? visibleDraftIds : [],
                        )
                      }
                    />
                  </th>
                )}
                <th className="w-12 px-3 py-3 text-center">#</th>
                <th className="w-[18%] whitespace-nowrap px-3.5 py-3">
                  เลขสำนวน / ใบสั่ง PTM
                </th>
                <th className="w-[18%] whitespace-nowrap px-3.5 py-3">
                  ผู้ถูกกล่าวหา (PDPA)
                </th>
                <th className="w-[26%] whitespace-nowrap px-3.5 py-3">
                  ทะเบียนรถ / ฐานความผิด
                </th>
                <th className="w-[11%] whitespace-nowrap px-3.5 py-3">
                  วันเกิดเหตุ
                </th>
                <th className="w-[10%] whitespace-nowrap px-3.5 py-3 text-right">
                  ค่าปรับ
                </th>
                <th className="w-[14%] whitespace-nowrap px-3.5 py-3">
                  สถานะ
                </th>
                <th className="w-[10%] whitespace-nowrap px-3.5 py-3 text-right">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={canIssueNotice && visibleDraftIds.length > 0 ? 9 : 8}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    กำลังโหลดข้อมูลสำนวน...
                  </td>
                </tr>
              ) : !data || data.items.length === 0 ? (
                <tr>
                  <td
                    colSpan={canIssueNotice && visibleDraftIds.length > 0 ? 9 : 8}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    ไม่พบสำนวนที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              ) : (
                data.items.map((item, idx) => {
                  const rowNo = (page - 1) * limit + idx + 1;
                  return (
                    <tr
                      key={item.id}
                      className="align-middle odd:bg-white even:bg-slate-50/40 transition hover:bg-sky-50/55"
                    >
                      {canIssueNotice && visibleDraftIds.length > 0 && (
                        <td className="px-3 py-2.5 text-center">
                          {item.status === 'DRAFT' ? (
                            <input
                              type="checkbox"
                              aria-label={`เลือกสำนวน ${item.caseNumber}`}
                              checked={selectedDraftIds.includes(item.id)}
                              onChange={(e) => {
                                setSelectedDraftIds((prev) =>
                                  e.target.checked
                                    ? [...prev, item.id]
                                    : prev.filter((id) => id !== item.id),
                                );
                              }}
                            />
                          ) : null}
                        </td>
                      )}
                      <td className="px-3 py-2.5 text-center text-xs font-medium tabular-nums text-slate-400">
                        {rowNo}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5">
                        <Link
                          to={`/cases/${item.id}`}
                          className="block font-semibold text-police-900 hover:text-police-700 hover:underline"
                        >
                          {item.caseNumber}
                        </Link>
                        <div className="font-mono text-[11px] text-slate-500">
                          {item.ptmTicketNo || '-'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5">
                        <div
                          className="max-w-[180px] truncate font-medium text-slate-900"
                          title={item.accused?.fullName || '-'}
                        >
                          {item.accused?.fullName || '-'}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {item.accused?.nationalIdMasked || '-'}
                        </div>
                      </td>
                      <td className="max-w-[270px] px-3.5 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-block max-w-[155px] truncate rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-800">
                            {item.licensePlate}
                          </span>
                          {(item._count?.evidences ?? 0) > 0 && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-police-700 ring-1 ring-sky-200/70">
                              <Camera className="h-3 w-3" />
                              {item._count?.evidences}
                            </span>
                          )}
                        </div>
                        <div
                          className="mt-0.5 truncate text-xs text-slate-600"
                          title={item.offenseTitle}
                        >
                          {item.offenseTitle}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5 text-xs tabular-nums text-slate-600">
                        {formatThaiDate(item.incidentAt)}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                        {formatCurrency(item.fineAmount)}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5">
                        <StatusBadge status={item.status} compact />
                        {item.installmentRequestStatus === 'PENDING' && (
                          <div className="mt-1">
                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                              มีคำร้องขอผ่อนชำระ
                            </span>
                          </div>
                        )}
                        {item.status === 'NOTICE_ISSUED' &&
                          item.explanationDueAt && (
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              ชี้แจง {formatThaiDate(item.explanationDueAt)}
                            </div>
                          )}
                        {(item.status === 'ORDER_ISSUED' ||
                          item.status === 'INSTALLMENT_ACTIVE') &&
                          item.paymentDueAt && (
                            <div className="mt-0.5 text-[11px] font-medium text-amber-700">
                              ชำระ {formatThaiDate(item.paymentDueAt)}
                            </div>
                          )}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                        <Link
                          to={`/cases/${item.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-police-900 shadow-2xs transition hover:border-police-700 hover:bg-police-900 hover:text-white"
                        >
                          เปิดสำนวน
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Always-Visible Full Pagination Bar */}
        {data && (
          <TablePagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            pageSize={limit}
            onPageChange={setPage}
            onPageSizeChange={setLimit}
            itemLabel="สำนวน"
          />
        )}
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap gap-2 text-[11px] text-slate-500">
        {Object.entries(CASE_STATUS_META).map(([key, meta]) => (
          <span key={key} className="inline-flex items-center gap-1">
            <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
            {meta.shortLabel}
          </span>
        ))}
      </div>

      {/* CSV Batch Import Modal (Track I) */}
      <Modal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title="นำเข้าร่างสำนวนจากไฟล์ CSV (ใบสั่งกล้อง PTM)"
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            อัปโหลดไฟล์ CSV (UTF-8) สูงสุด 100 แถวต่อครั้ง ระบบจะสร้างเป็น{' '}
            <strong>ร่างสำนวน (DRAFT)</strong>{' '}
            พร้อมเข้ารหัสเลขบัตรประชาชนตาม PDPA โดยอัตโนมัติ
            <div className="mt-2">
              <button
                type="button"
                onClick={handleDownloadCsvTemplate}
                className="inline-flex items-center gap-1 font-semibold text-police-900 underline"
              >
                <Download className="h-3.5 w-3.5" />
                ดาวน์โหลดไฟล์ Template ตัวอย่าง (.csv)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              เลือกไฟล์ CSV *
            </label>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFileChange}
              className="mt-1 block w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            {importFileName && (
              <div className="mt-1 text-xs text-slate-600">
                ไฟล์ที่เลือก: <strong>{importFileName}</strong> (พบข้อมูล{' '}
                <strong>{importRows.length}</strong> แถว)
              </div>
            )}
          </div>

          {importError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {importError}
            </div>
          )}

          {importResult && (
            <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
              <div className="font-semibold">
                นำเข้าสำเร็จ {importResult.createdCount} สำนวน • ไม่สำเร็จ{' '}
                {importResult.failedCount} แถว
              </div>
              {importResult.errors.length > 0 && (
                <ul className="max-h-32 list-disc space-y-0.5 overflow-y-auto pl-4 text-rose-700">
                  {importResult.errors.map((err) => (
                    <li key={`${err.rowIndex}-${err.licensePlate}`}>
                      แถวที่ {err.rowIndex} ({err.licensePlate || '-'}):{' '}
                      {err.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              ปิด
            </button>
            <button
              type="button"
              disabled={
                importRows.length === 0 || batchImportMutation.isPending
              }
              onClick={() => batchImportMutation.mutate(importRows)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-police-900 px-4 py-2 text-xs font-semibold text-white hover:bg-police-950 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {batchImportMutation.isPending
                ? 'กำลังนำเข้า...'
                : `ยืนยันนำเข้า (${importRows.length} แถว)`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
