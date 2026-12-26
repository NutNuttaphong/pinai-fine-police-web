import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Download, TrendingUp } from 'lucide-react';
import { apiFetch, downloadAuthenticatedFile } from '../../shared/api/http';
import {
  PoliceStation,
  ReportSummaryResponse,
} from '../../shared/types/domain';
import { formatCurrency } from '../../shared/utils/format';
import { useAuth } from '../auth/AuthContext';

export function ReportsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [stationId, setStationId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [exporting, setExporting] = useState(false);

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
  });

  const { data: stations } = useQuery({
    queryKey: ['master-stations-report'],
    queryFn: () => apiFetch<PoliceStation[]>('/master-data/stations'),
    enabled: isAdmin,
  });

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await downloadAuthenticatedFile(
        qs ? `/reports/export?${qs}` : '/reports/export',
        `pinai-fine-report-${new Date().toISOString().slice(0, 10)}.csv`,
      );
    } finally {
      setExporting(false);
    }
  };

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        ท่านไม่มีสิทธิ์เข้าถึงหน้ารายงานสถิติ หรือไม่สามารถโหลดข้อมูลได้
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-police-900 sm:text-2xl">
            <BarChart3 className="h-6 w-6 text-police-700" />
            รายงานสถิติสำนวนพินัยและยอดจัดเก็บ
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            สรุปผลการดำเนินงานแยกตามสถานีตำรวจ ฐานความผิด และอัตราจัดเก็บค่าปรับ (รองรับส่งออก Excel/CSV)
          </p>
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
                onChange={(e) => setStationId(e.target.value)}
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
              onChange={(e) => setDateFrom(e.target.value)}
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
              onChange={(e) => setDateTo(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {isLoading || !data ? (
        <div className="py-10 text-center text-sm text-slate-500">
          กำลังประมวลผลรายงานสถิติ...
        </div>
      ) : (
        <>
          {/* Overview KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-police-900 p-5 text-white shadow-xs">
              <div className="text-xs text-slate-300">สำนวนทั้งหมดในช่วงเวลา</div>
              <div className="mt-2 text-2xl font-bold">
                {data.overview.totalCases} สำนวน
              </div>
              <div className="mt-1 text-xs text-gold-400">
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
              <div className="mt-1 text-xs text-emerald-700">
                อัตราจัดเก็บ {data.overview.collectionRatePercent}% จากยอดรวม{' '}
                {formatCurrency(data.overview.totalFineAmount)}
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

          {/* By Station Table */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <h2 className="text-sm font-bold text-police-900">
                สรุปผลการดำเนินงานแยกตามสถานีตำรวจ
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600">
                  <tr>
                    <th className="px-4 py-3">สถานีตำรวจ</th>
                    <th className="px-3 py-3 text-right">ทั้งหมด</th>
                    <th className="px-3 py-3 text-right">ชำระครบ</th>
                    <th className="px-3 py-3 text-right">ส่งกลับแก้ไข</th>
                    <th className="px-3 py-3 text-right">รออนุมัติอัยการ</th>
                    <th className="px-3 py-3 text-right">ส่งอัยการ ม.23</th>
                    <th className="px-4 py-3 text-right">ยอดปรับรวม</th>
                    <th className="px-4 py-3 text-right">จัดเก็บแล้ว</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.byStation.map((row) => (
                    <tr key={row.stationId} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-police-900">
                          {row.stationName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {row.stationCode} • {row.province}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold">
                        {row.totalCases}
                      </td>
                      <td className="px-3 py-3 text-right text-emerald-700">
                        {row.paidClosed}
                      </td>
                      <td className="px-3 py-3 text-right text-rose-700">
                        {row.returnedForRevision}
                      </td>
                      <td className="px-3 py-3 text-right text-indigo-700">
                        {row.pendingProsecution}
                      </td>
                      <td className="px-3 py-3 text-right font-medium text-rose-800">
                        {row.referredProsecutor}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatCurrency(row.totalFineAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                        {formatCurrency(row.collectedAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Top Offenses */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <h2 className="text-sm font-bold text-police-900">
                สถิติฐานความผิดทางพินัยที่พบมากที่สุด
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600">
                  <tr>
                    <th className="px-4 py-3">รหัส</th>
                    <th className="px-4 py-3">ฐานความผิด</th>
                    <th className="px-4 py-3 text-right">จำนวนสำนวน</th>
                    <th className="px-4 py-3 text-right">ยอดค่าปรับรวม</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.byOffense.map((off) => (
                    <tr key={off.offenseCode} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-police-900">
                        {off.offenseCode}
                      </td>
                      <td className="px-4 py-3">{off.offenseTitle}</td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {off.caseCount}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatCurrency(off.totalFineAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
