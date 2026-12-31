import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Download, RotateCcw, TrendingUp } from 'lucide-react';
import { apiFetch, downloadAuthenticatedFile } from '../../shared/api/http';
import {
  PoliceStation,
  ReportSummaryResponse,
} from '../../shared/types/domain';
import { useToast } from '../../shared/components/ToastContext';
import { TablePagination } from '../../shared/components/TablePagination';
import { formatCurrency } from '../../shared/utils/format';
import { hasPermission } from '../../shared/constants/permissions';
import { useAuth } from '../auth/AuthContext';

export function ReportsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canViewReports = hasPermission(user?.role, 'REPORT_VIEW');
  const isAdmin = user?.role === 'ADMIN';

  const [stationId, setStationId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [exporting, setExporting] = useState(false);

  // Table pagination state for both summary tables
  const [stationPage, setStationPage] = useState(1);
  const [stationPageSize, setStationPageSize] = useState(5);
  const [offensePage, setOffensePage] = useState(1);
  const [offensePageSize, setOffensePageSize] = useState(5);

  const resetTablePages = () => {
    setStationPage(1);
    setOffensePage(1);
  };

  const params = new URLSearchParams();
  if (isAdmin && stationId) params.set('stationId', stationId);
  if (dateFrom) params.set('dateFrom', dateFrom);
  if (dateTo) params.set('dateTo', dateTo);
  const qs = params.toString();

  const { data, isLoading, error } = useQuery({
    queryKey: ['reports-summary', stationId, dateFrom, dateTo],
    queryFn: () =>
      apiFetch<ReportSummaryResponse>(
        qs ? `/reports/summary?${qs}` : '/reports/summary',
      ),
    enabled: canViewReports,
  });

  const { data: stations } = useQuery({
    queryKey: ['master-stations-report'],
    queryFn: () => apiFetch<PoliceStation[]>('/master-data/stations'),
    enabled: canViewReports && isAdmin,
  });

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await downloadAuthenticatedFile(
        qs ? `/reports/export?${qs}` : '/reports/export',
        `pinai-fine-report-${new Date().toISOString().slice(0, 10)}.csv`,
      );
      showToast({
        type: 'success',
        title: 'ส่งออกรายงาน CSV เรียบร้อยแล้ว',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'ส่งออกรายงาน CSV ไม่สำเร็จ',
        description:
          err instanceof Error ? err.message : 'กรุณาลองใหม่อีกครั้ง',
      });
    } finally {
      setExporting(false);
    }
  };

  if (!canViewReports) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        ท่านไม่มีสิทธิ์เข้าถึงหน้ารายงานสถิติ
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="h-11 w-1.5 shrink-0 bg-police-900" />
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold text-black sm:text-2xl">
              <BarChart3 className="h-5 w-5 text-police-900" />
              รายงานสถิติสำนวนพินัยและยอดจัดเก็บ
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              สรุปผลการดำเนินงานแยกตามสถานีตำรวจ ฐานความผิด และอัตราจัดเก็บค่าปรับ (รองรับส่งออก Excel/CSV)
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={exporting || isLoading}
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-police-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-police-800 disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'กำลังส่งออก...' : 'ส่งออกรายงาน CSV (Excel)'}
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {isAdmin && (
            <div>
              <label className="block text-xs font-medium text-slate-600">
                สถานีตำรวจ
              </label>
              <select
                value={stationId}
                onChange={(e) => {
                  setStationId(e.target.value);
                  resetTablePages();
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">ทุกสถานีตำรวจ</option>
                {stations?.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.province})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600">
              ตั้งแต่วันที่เกิดเหตุ
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                resetTablePages();
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">
              ถึงวันที่เกิดเหตุ
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                resetTablePages();
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        {(stationId || dateFrom || dateTo) && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setStationId('');
                setDateFrom('');
                setDateTo('');
                resetTablePages();
              }}
              className="inline-flex items-center gap-1 rounded border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ล้างตัวกรอง
            </button>
          </div>
        )}
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error instanceof Error
            ? error.message
            : 'ไม่สามารถโหลดข้อมูลรายงานสถิติได้ กรุณาตรวจสอบตัวกรองและลองใหม่อีกครั้ง'}
        </div>
      ) : isLoading || !data ? (
        <div className="py-10 text-center text-sm text-slate-500">
          กำลังประมวลผลรายงานสถิติ...
        </div>
      ) : (
        <>
          {/* Overview KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-gradient-to-br from-police-950 to-police-900 p-5 text-white shadow-xs">
              <div className="text-xs text-slate-300">สำนวนทั้งหมดในช่วงเวลา</div>
              <div className="mt-2 text-2xl font-bold">
                {data.overview.totalCases} สำนวน
              </div>
              <div className="mt-1 text-xs text-rose-200">
                ชำระครบแล้ว {data.overview.paidClosedCount} สำนวน
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium">
                <span>ยอดจัดเก็บค่าปรับจริง</span>
                <TrendingUp className="h-4 w-4" />
              </div>
              <div className="mt-2 text-2xl font-bold">
                {formatCurrency(data.overview.totalCollectedAmount)}
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-emerald-200/70">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all"
                  style={{
                    width: `${Math.min(100, Math.max(0, data.overview.collectionRatePercent))}%`,
                  }}
                />
              </div>
              <div className="mt-1 text-xs text-emerald-700">
                อัตราจัดเก็บ {data.overview.collectionRatePercent}% จากยอดที่มีคำสั่งปรับ{' '}
                {formatCurrency(
                  data.overview.collectibleFineAmount ??
                    data.overview.totalFineAmount,
                )}
              </div>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-5 text-indigo-900 shadow-xs">
              <div className="text-xs font-medium">รออนุมัติส่งอัยการ (3 ขั้น)</div>
              <div className="mt-2 text-2xl font-bold">
                {data.overview.pendingApprovalCount} สำนวน
              </div>
              <div className="mt-1 text-xs text-indigo-700">
                ส่งกลับแก้ไข {data.overview.returnedForRevisionCount} สำนวน
              </div>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-rose-900 shadow-xs">
              <div className="text-xs font-medium">ส่งสำนวนอัยการแล้ว (ม.23)</div>
              <div className="mt-2 text-2xl font-bold">
                {data.overview.referredProsecutorCount} สำนวน
              </div>
              <div className="mt-1 text-xs text-rose-700">
                ผ่านการลงนามครบ 3 ลำดับขั้น
              </div>
            </div>
          </div>

          {/* By Station Table List + Pagination */}
          {(() => {
            const stationTotal = data.byStation.length;
            const stationTotalPages = Math.max(
              1,
              Math.ceil(stationTotal / stationPageSize),
            );
            const safeStationPage = Math.min(stationPage, stationTotalPages);
            const stationRows = data.byStation.slice(
              (safeStationPage - 1) * stationPageSize,
              safeStationPage * stationPageSize,
            );

            return (
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
                  <h2 className="text-sm font-bold text-police-900">
                    สรุปผลการดำเนินงานแยกตามสถานีตำรวจ
                  </h2>
                  <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700">
                    {stationTotal} สถานี
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] border-collapse text-left text-[13px]">
                    <thead className="border-b border-slate-200 bg-slate-100/90 text-[11px] font-semibold tracking-wide text-slate-600">
                      <tr>
                        <th className="w-11 px-3 py-3 text-center">#</th>
                        <th className="w-[24%] px-3.5 py-3">สถานีตำรวจ</th>
                        <th className="px-3 py-3 text-right">ทั้งหมด</th>
                        <th className="px-3 py-3 text-right">ชำระครบ</th>
                        <th className="px-3 py-3 text-right">ส่งกลับแก้ไข</th>
                        <th className="px-3 py-3 text-right">รออนุมัติอัยการ</th>
                        <th className="px-3 py-3 text-right">ส่งอัยการ ม.23</th>
                        <th className="px-3.5 py-3 text-right">ยอดปรับรวม</th>
                        <th className="px-4 py-3 text-right">จัดเก็บแล้ว</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stationRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={9}
                            className="px-4 py-10 text-center text-sm text-slate-500"
                          >
                            ไม่พบข้อมูลตามเงื่อนไขที่เลือก
                          </td>
                        </tr>
                      ) : (
                        stationRows.map((row, idx) => {
                          const rowNo =
                            (safeStationPage - 1) * stationPageSize + idx + 1;
                          return (
                            <tr
                              key={row.stationId}
                              className="align-middle odd:bg-white even:bg-slate-50/40 transition hover:bg-sky-50/55"
                            >
                              <td className="px-3 py-2.5 text-center text-xs font-medium tabular-nums text-slate-400">
                                {rowNo}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <div className="font-semibold text-police-900">
                                  {row.stationName}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {row.stationCode} • {row.province}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                                {row.totalCases}
                              </td>
                              <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700">
                                {row.paidClosed}
                              </td>
                              <td className="px-3 py-2.5 text-right tabular-nums text-rose-700">
                                {row.returnedForRevision}
                              </td>
                              <td className="px-3 py-2.5 text-right tabular-nums text-indigo-700">
                                {row.pendingProsecution}
                              </td>
                              <td className="px-3 py-2.5 text-right font-medium tabular-nums text-rose-800">
                                {row.referredProsecutor}
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5 text-right tabular-nums">
                                {formatCurrency(row.totalFineAmount)}
                              </td>
                              <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-emerald-700">
                                {formatCurrency(row.collectedAmount)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  page={safeStationPage}
                  totalPages={stationTotalPages}
                  total={stationTotal}
                  pageSize={stationPageSize}
                  onPageChange={setStationPage}
                  onPageSizeChange={(nextSize) => {
                    setStationPageSize(nextSize);
                    setStationPage(1);
                  }}
                  itemLabel="สถานี"
                />
              </section>
            );
          })()}

          {/* Top Offenses Table List + Pagination */}
          {(() => {
            const offenseTotal = data.byOffense.length;
            const offenseTotalPages = Math.max(
              1,
              Math.ceil(offenseTotal / offensePageSize),
            );
            const safeOffensePage = Math.min(offensePage, offenseTotalPages);
            const offenseRows = data.byOffense.slice(
              (safeOffensePage - 1) * offensePageSize,
              safeOffensePage * offensePageSize,
            );
            const maxOffenseCount = Math.max(
              1,
              ...data.byOffense.map((o) => o.caseCount),
            );

            return (
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
                  <h2 className="text-sm font-bold text-police-900">
                    สถิติฐานความผิดทางพินัยที่พบมากที่สุด
                  </h2>
                  <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700">
                    {offenseTotal} ฐานความผิด
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
                    <thead className="border-b border-slate-200 bg-slate-100/90 text-[11px] font-semibold tracking-wide text-slate-600">
                      <tr>
                        <th className="w-11 px-3 py-3 text-center">#</th>
                        <th className="w-28 px-3.5 py-3">รหัส</th>
                        <th className="px-3.5 py-3">ฐานความผิด</th>
                        <th className="w-32 px-3.5 py-3 text-right">
                          จำนวนสำนวน
                        </th>
                        <th className="w-40 px-4 py-3 text-right">
                          ยอดค่าปรับรวม
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {offenseRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-10 text-center text-sm text-slate-500"
                          >
                            ไม่พบสถิติฐานความผิดตามเงื่อนไขที่เลือก
                          </td>
                        </tr>
                      ) : (
                        offenseRows.map((off, idx) => {
                          const rowNo =
                            (safeOffensePage - 1) * offensePageSize + idx + 1;
                          const pct = Math.round(
                            (off.caseCount / maxOffenseCount) * 100,
                          );
                          return (
                            <tr
                              key={off.offenseCode}
                              className="align-middle odd:bg-white even:bg-slate-50/40 transition hover:bg-sky-50/55"
                            >
                              <td className="px-3 py-2.5 text-center text-xs font-medium tabular-nums text-slate-400">
                                {rowNo}
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5">
                                <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-police-900">
                                  {off.offenseCode}
                                </span>
                              </td>
                              <td className="px-3.5 py-2.5">
                                <div className="font-medium text-slate-900">
                                  {off.offenseTitle}
                                </div>
                                <div className="mt-1.5 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-police-900"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                                {off.caseCount}
                              </td>
                              <td className="whitespace-nowrap px-4 py-2.5 text-right font-medium tabular-nums text-slate-900">
                                {formatCurrency(off.totalFineAmount)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  page={safeOffensePage}
                  totalPages={offenseTotalPages}
                  total={offenseTotal}
                  pageSize={offensePageSize}
                  onPageChange={setOffensePage}
                  onPageSizeChange={(nextSize) => {
                    setOffensePageSize(nextSize);
                    setOffensePage(1);
                  }}
                  itemLabel="ฐานความผิด"
                />
              </section>
            );
          })()}
        </>
      )}
    </div>
  );
}
