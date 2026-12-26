import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Camera, ChevronRight, PlusCircle, Search } from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import {
  CaseStatus,
  PaginatedCasesResponse,
} from '../../shared/types/domain';
import { CASE_STATUS_META } from '../../shared/constants/domain';
import { StatusBadge } from '../../shared/components/StatusBadge';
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
  { value: 'REFERRED_PROSECUTOR', label: 'ส่งอัยการ ม.23' },
];

export function CasesListPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'' | CaseStatus>('');
  const [page, setPage] = useState(1);

  const queryParams = new URLSearchParams();
  if (search.trim()) queryParams.set('search', search.trim());
  if (status) queryParams.set('status', status);
  queryParams.set('page', String(page));
  queryParams.set('limit', '10');

  const { data, isLoading } = useQuery({
    queryKey: ['cases', search, status, page],
    queryFn: () =>
      apiFetch<PaginatedCasesResponse>(`/cases?${queryParams.toString()}`),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-police-900 sm:text-2xl">
            ทะเบียนสำนวนพินัยจราจร
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            ค้นหาและจัดการสำนวนทั้งหมดภายในขอบเขตอำนาจหน้าที่ (เลขบัตรประชาชนถูกปกปิดตาม PDPA)
          </p>
        </div>
        {hasPermission(user?.role, 'CASE_CREATE') && (
          <Link
            to="/cases/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-police-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-police-800"
          >
            <PlusCircle className="h-4 w-4" />
            สร้างสำนวนใหม่
          </Link>
        )}
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ค้นหาเลขสำนวน, เลขใบสั่ง PTM, ทะเบียนรถ, ชื่อผู้ถูกกล่าวหา..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-4 pl-10 text-sm focus:border-police-700 focus:ring-2 focus:ring-police-700/20 focus:outline-none"
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as '' | CaseStatus);
              setPage(1);
            }}
            aria-label="กรองตามสถานะสำนวน"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-police-700 focus:outline-none"
          >
            {STATUS_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                สถานะ: {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/90 text-xs text-slate-600">
              <tr>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">
                  เลขสำนวน / ใบสั่ง PTM
                </th>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">
                  ผู้ถูกกล่าวหา (PDPA)
                </th>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">
                  ฐานความผิด / ทะเบียนรถ
                </th>
                <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">
                  ค่าปรับ
                </th>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">
                  สถานะ
                </th>
                <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    กำลังโหลดข้อมูลสำนวน...
                  </td>
                </tr>
              ) : !data || data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    ไม่พบสำนวนที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              ) : (
                data.items.map((item) => (
                  <tr
                    key={item.id}
                    className="align-middle transition hover:bg-sky-50/35"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <Link
                        to={`/cases/${item.id}`}
                        className="block font-semibold text-police-900 hover:text-police-700 hover:underline"
                      >
                        {item.caseNumber}
                      </Link>
                      <div className="mt-0.5 font-mono text-xs text-slate-500">
                        {item.ptmTicketNo || 'ไม่มีเลขใบสั่ง PTM'}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div
                        className="max-w-[190px] truncate font-medium text-slate-900"
                        title={item.accused?.fullName || '-'}
                      >
                        {item.accused?.fullName || '-'}
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-slate-500">
                        {item.accused?.nationalIdMasked || '-'}
                      </div>
                    </td>
                    <td className="min-w-[230px] max-w-[300px] px-4 py-3.5">
                      <div
                        className="truncate font-medium text-slate-900"
                        title={item.offenseTitle}
                      >
                        {item.offenseTitle}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                        <span className="whitespace-nowrap font-medium text-slate-700">
                          {item.licensePlate}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="whitespace-nowrap">
                          เกิดเหตุ {formatThaiDate(item.incidentAt)}
                        </span>
                        {(item._count?.evidences ?? 0) > 0 && (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-police-700 ring-1 ring-sky-200/70">
                            <Camera className="h-3 w-3 shrink-0" />
                            {item._count?.evidences} รูป
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                      {formatCurrency(item.fineAmount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <StatusBadge status={item.status} compact />
                      {item.status === 'NOTICE_ISSUED' && item.explanationDueAt && (
                        <div className="mt-1 text-[11px] text-slate-500">
                          ชี้แจงภายใน {formatThaiDate(item.explanationDueAt)}
                        </div>
                      )}
                      {(item.status === 'ORDER_ISSUED' ||
                        item.status === 'INSTALLMENT_ACTIVE') &&
                        item.paymentDueAt && (
                          <div className="mt-1 text-[11px] font-medium text-amber-700">
                            ชำระภายใน {formatThaiDate(item.paymentDueAt)}
                          </div>
                        )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <Link
                        to={`/cases/${item.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-police-900 shadow-2xs transition hover:border-police-700 hover:bg-police-900 hover:text-white"
                      >
                        เปิดสำนวน
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {data && data.meta.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <div>
              แสดงหน้า {data.meta.page} จาก {data.meta.totalPages} (รวม{' '}
              {data.meta.total} สำนวน)
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-md border border-slate-200 px-3 py-1 disabled:opacity-40"
              >
                ก่อนหน้า
              </button>
              <button
                type="button"
                disabled={page >= data.meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-md border border-slate-200 px-3 py-1 disabled:opacity-40"
              >
                ถัดไป
              </button>
            </div>
          </div>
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
    </div>
  );
}
