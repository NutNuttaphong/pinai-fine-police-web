import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Download, History, Search } from 'lucide-react';
import { apiFetch, downloadAuthenticatedFile } from '../../shared/api/http';
import { GlobalAuditLogsResponse } from '../../shared/types/domain';
import { ROLE_LABELS } from '../../shared/constants/domain';
import { formatThaiDateTime } from '../../shared/utils/format';

export function AuditLogsPage() {
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (action) params.set('action', action);
  if (dateFrom) params.set('dateFrom', dateFrom);
  if (dateTo) params.set('dateTo', dateTo);
  params.set('page', String(page));
  params.set('limit', '20');

  const { data, isLoading, error } = useQuery({
    queryKey: ['global-audit-logs', search, action, dateFrom, dateTo, page],
    queryFn: () =>
      apiFetch<GlobalAuditLogsResponse>(`/audit-logs?${params.toString()}`),
  });

  const handleExport = async () => {
    setExporting(true);
    try {
      const exportParams = new URLSearchParams(params);
      exportParams.delete('page');
      exportParams.delete('limit');
      const qs = exportParams.toString();
      await downloadAuthenticatedFile(
        qs ? `/audit-logs/export?${qs}` : '/audit-logs/export',
        `pinai-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`,
      );
    } finally {
      setExporting(false);
    }
  };

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        เฉพาะผู้ดูแลระบบส่วนกลาง (ADMIN) เท่านั้นที่สามารถเข้าถึง Global Audit Log ได้
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-police-900">
            <History className="h-6 w-6 text-police-700" />
            Global Audit Log (บันทึกการตรวจสอบย้อนหลังทั้งระบบ)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            ติดตามทุกการเข้าสู่ระบบ การเปลี่ยนแปลงสถานะสำนวน การอนุมัติ และการจัดการสิทธิ์ผู้ใช้งาน
          </p>
        </div>

        <button
          type="button"
          disabled={exporting || isLoading}
          onClick={handleExport}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-police-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-police-800 disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'กำลังส่งออก...' : 'ส่งออก Audit Log (CSV)'}
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ค้นหารหัสเจ้าหน้าที่, ชื่อ, เลขสำนวน, IP..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-4 pl-10 text-sm"
            />
          </div>

          <select
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
            aria-label="กรองตามประเภทการกระทำ"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">ทุก Action</option>
            {data?.actions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="ตั้งแต่วันที่"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="ถึงวันที่"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">วันเวลา</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">ผู้ดำเนินการ</th>
                <th className="px-4 py-3">สำนวนที่เกี่ยวข้อง</th>
                <th className="px-4 py-3">รายละเอียด (After)</th>
                <th className="px-4 py-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    กำลังโหลดประวัติ Audit Log...
                  </td>
                </tr>
              ) : !data || data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    ไม่พบรายการ Audit Log ตามเงื่อนไข
                  </td>
                </tr>
              ) : (
                data.items.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {formatThaiDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-police-900">
                      {log.action}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {log.actor.rank} {log.actor.fullName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {log.actor.officerCode} • {ROLE_LABELS[log.actor.role]}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {log.case ? (
                        <Link
                          to={`/cases/${log.case.id}`}
                          className="font-semibold text-police-700 hover:underline"
                        >
                          {log.case.caseNumber}
                        </Link>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 font-mono text-[11px] text-slate-600">
                      {log.afterJson || log.beforeJson || '-'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                      {log.ipAddress || '-'}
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
              หน้า {data.meta.page} / {data.meta.totalPages} (ทั้งหมด{' '}
              {data.meta.total} รายการ)
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded border border-slate-200 px-3 py-1 disabled:opacity-40"
              >
                ก่อนหน้า
              </button>
              <button
                type="button"
                disabled={page >= data.meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border border-slate-200 px-3 py-1 disabled:opacity-40"
              >
                ถัดไป
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
