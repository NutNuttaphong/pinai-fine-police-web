import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Gavel,
} from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import {
  DashboardSummary,
  PaginatedCasesResponse,
} from '../../shared/types/domain';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { TablePagination } from '../../shared/components/TablePagination';
import {
  formatCurrency,
  formatThaiDate,
  getDaysRemaining,
} from '../../shared/utils/format';
import { hasPermission } from '../../shared/constants/permissions';
import { useAuth } from '../auth/AuthContext';

export function DashboardPage() {
  const { user } = useAuth();
  const [recentPage, setRecentPage] = useState(1);
  const [recentPageSize, setRecentPageSize] = useState(5);

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => apiFetch<DashboardSummary>('/dashboard/summary'),
  });

  const {
    data: recentCasesPage,
    isLoading: loadingRecent,
    isFetching: fetchingRecent,
  } = useQuery({
    queryKey: ['dashboard-recent-cases', recentPage, recentPageSize],
    queryFn: () =>
      apiFetch<PaginatedCasesResponse>(
        `/cases?page=${recentPage}&limit=${recentPageSize}&sortBy=updatedAt`,
      ),
    placeholderData: (prev) => prev,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        ไม่สามารถโหลดข้อมูลแดชบอร์ดได้ กรุณาลองใหม่อีกครั้ง
      </div>
    );
  }

  const awaitingAction =
    (data.statusCounts.DRAFT ?? 0) +
    (data.statusCounts.NOTICE_ISSUED ?? 0) +
    (data.statusCounts.EXPLANATION_RECEIVED ?? 0) +
    (data.statusCounts.RETURNED_FOR_REVISION ?? 0);

  const canAccessProsecution =
    hasPermission(user?.role, 'PROSECUTION_REQUEST') ||
    hasPermission(user?.role, 'PROSECUTION_APPROVE_STEP_2') ||
    hasPermission(user?.role, 'PROSECUTION_APPROVE_STEP_3') ||
    hasPermission(user?.role, 'PROSECUTION_REFER');

  const kpis = [
    {
      label: 'สำนวนพินัยทั้งหมด',
      value: `${data.totalCases} สำนวน`,
      sub: `ระหว่างดำเนินการ ${awaitingAction} สำนวน`,
      icon: FileText,
      to: '/cases',
      tone: 'bg-gradient-to-br from-police-950 to-police-900 text-white border border-police-900',
    },
    {
      label: 'ออกคำสั่งปรับ / ผ่อนชำระ',
      value: `${(data.statusCounts.ORDER_ISSUED ?? 0) + (data.statusCounts.INSTALLMENT_ACTIVE ?? 0)} สำนวน`,
      sub: `มูลค่าค่าปรับรวม ${formatCurrency(data.totalFineAmount)}`,
      icon: Clock,
      to: '/cases?status=ORDER_ISSUED',
      tone: 'bg-amber-50 text-amber-800 border border-amber-200',
    },
    {
      label: 'ชำระครบ / ยุติเรื่องแล้ว',
      value: `${(data.statusCounts.PAID_CLOSED ?? 0) + (data.statusCounts.DISMISSED ?? 0)} สำนวน`,
      sub: `ยอดจัดเก็บแล้ว ${formatCurrency(data.totalCollectedAmount)}`,
      icon: CheckCircle2,
      to: '/cases?status=PAID_CLOSED',
      tone: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    },
    {
      label: 'ส่งสำนวนอัยการ (ม.23)',
      value: `${data.statusCounts.REFERRED_PROSECUTOR ?? 0} สำนวน`,
      sub: `รออนุมัติส่งอัยการ ${data.statusCounts.PENDING_PROSECUTION_APPROVAL ?? 0} • เร่งด่วน ${data.urgentCases.length}`,
      icon: Gavel,
      to: canAccessProsecution
        ? '/prosecution'
        : '/cases?status=REFERRED_PROSECUTOR',
      tone: 'bg-rose-50 text-rose-800 border border-rose-200',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="h-11 w-1.5 shrink-0 bg-police-900" />
          <div>
            <h1 className="text-xl font-bold text-black sm:text-2xl">
              แดชบอร์ดภาพรวมสำนวนพินัยจราจร
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              ติดตามสถานะสำนวน กรอบเวลาชี้แจง 30 วัน และยอดจัดเก็บค่าปรับเป็นพินัย
            </p>
          </div>
        </div>
        <Link
          to="/cases"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-police-900 shadow-xs transition hover:bg-slate-50"
        >
          ดูทะเบียนสำนวนทั้งหมด
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Role-Specific Action Workbench ("งานที่ต้องทำวันนี้") */}
      {data.myTasks && data.myTasks.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-police-950">
                งานรอดำเนินการตามบทบาทของท่าน
              </h2>
              <p className="text-xs text-slate-500">
                คลิกที่การ์ดงานเพื่อเข้าสู่รายการสำนวนที่รอดำเนินการทันที
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {data.myTasks.map((task) => {
              const badgeTone =
                task.tone === 'crimson'
                  ? 'bg-rose-100 text-rose-800'
                  : task.tone === 'amber'
                    ? 'bg-amber-100 text-amber-800'
                    : task.tone === 'indigo'
                      ? 'bg-indigo-100 text-indigo-800'
                      : task.tone === 'emerald'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-sky-100 text-police-900';
              return (
                <Link
                  key={task.key}
                  to={task.to}
                  className="group flex items-center justify-between gap-3 rounded-[6px] border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-police-900 hover:bg-white hover:shadow-xs"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 group-hover:text-police-900">
                      {task.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">
                      {task.description}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-sm font-bold tabular-nums ${badgeTone}`}
                    >
                      {task.count}
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-police-900" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* KPI Grid (Clickable) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const isDark = kpi.tone.includes('bg-police-900');
          return (
            <Link
              key={kpi.label}
              to={kpi.to}
              className={`block rounded-xl p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md ${kpi.tone}`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-medium ${
                    isDark ? 'text-slate-300' : 'opacity-80'
                  }`}
                >
                  {kpi.label}
                </span>
                <Icon className="h-5 w-5 opacity-80" />
              </div>
              <div className="mt-3 text-2xl font-bold">{kpi.value}</div>
              <div
                className={`mt-1 text-xs ${
                  isDark ? 'text-rose-200' : 'opacity-75'
                }`}
              >
                {kpi.sub}
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Urgent Deadlines */}
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-1">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-semibold text-slate-900">
                แจ้งเตือนครบกำหนดเร่งด่วน
              </h2>
            </div>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
              {data.urgentCases.length}
            </span>
          </div>

          {data.urgentCases.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              ไม่มีสำนวนใกล้ครบกำหนดหรือเกินกำหนดชำระในขณะนี้
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.urgentCases.map((u) => {
                const days = getDaysRemaining(u.dueDate);
                const isPrescription = u.alertType === 'PRESCRIPTION_EXPIRING';
                const isOverdue = u.alertType === 'PAYMENT_OVERDUE';
                const isCritical = isOverdue || isPrescription;
                return (
                  <Link
                    key={`${u.alertType}-${u.id}`}
                    to={`/cases/${u.id}`}
                    className={`block rounded-lg border p-3 transition hover:shadow-xs ${
                      isCritical
                        ? 'border-rose-200 bg-rose-50/60 hover:bg-rose-50'
                        : 'border-amber-200 bg-amber-50/60 hover:bg-amber-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-900">{u.caseNumber}</span>
                      <span
                        className={isCritical ? 'text-rose-700' : 'text-amber-800'}
                      >
                        {isPrescription
                          ? days !== null && days <= 0
                            ? 'ขาดอายุความแล้ว!'
                            : `อายุความเหลือ ${Math.max(0, days ?? 0)} วัน`
                          : isOverdue
                            ? 'เกินกำหนดชำระ'
                            : days !== null
                              ? `เหลือ ${Math.max(0, days)} วัน`
                              : 'ใกล้ครบกำหนด'}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-700">
                      {u.accusedName} • {u.licensePlate}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">
                      {isPrescription ? 'วันครบอายุความ' : 'ครบกำหนด'}:{' '}
                      {formatThaiDate(u.dueDate)}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Cases (Structured Table List + Pagination) */}
        <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Banknote className="h-5 w-5 text-police-700" />
              <h2 className="text-base font-semibold text-slate-900">
                สำนวนที่มีความเคลื่อนไหวล่าสุด
              </h2>
            </div>
            <Link
              to="/cases"
              className="inline-flex items-center gap-1 text-xs font-semibold text-police-700 hover:underline"
            >
              ดูทั้งหมด
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div
            className={`flex-1 overflow-x-auto transition-opacity ${
              fetchingRecent && !loadingRecent ? 'opacity-70' : 'opacity-100'
            }`}
          >
            <table className="w-full min-w-[580px] border-collapse text-left text-[13px]">
              <thead className="border-b border-slate-200 bg-slate-100/90 text-[11px] font-semibold tracking-wide text-slate-600">
                <tr>
                  <th className="w-9 px-2.5 py-3 text-center">#</th>
                  <th className="w-[30%] px-2.5 py-3">เลขสำนวน / ฐานความผิด</th>
                  <th className="w-[24%] px-2.5 py-3">ผู้ถูกกล่าวหา / ทะเบียน</th>
                  <th className="w-[15%] px-2.5 py-3 text-right">ค่าปรับ</th>
                  <th className="w-[18%] px-2.5 py-3">สถานะ</th>
                  <th className="w-[11%] px-2.5 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingRecent && !recentCasesPage ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-sm text-slate-400"
                    >
                      กำลังโหลดรายการสำนวน...
                    </td>
                  </tr>
                ) : (recentCasesPage?.items.length ?? 0) === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-sm text-slate-500"
                    >
                      ยังไม่มีรายการสำนวนในระบบ
                    </td>
                  </tr>
                ) : (
                  recentCasesPage!.items.map((item, idx) => {
                    const rowNo = (recentPage - 1) * recentPageSize + idx + 1;
                    return (
                      <tr
                        key={item.id}
                        className="align-middle odd:bg-white even:bg-slate-50/40 transition hover:bg-sky-50/55"
                      >
                        <td className="px-2.5 py-2.5 text-center text-xs font-medium tabular-nums text-slate-400">
                          {rowNo}
                        </td>
                        <td className="max-w-[180px] px-2.5 py-2.5">
                          <Link
                            to={`/cases/${item.id}`}
                            className="block truncate font-semibold text-police-900 hover:text-police-700 hover:underline"
                          >
                            {item.caseNumber}
                          </Link>
                          <div
                            className="truncate text-xs text-slate-500"
                            title={item.offenseTitle}
                          >
                            {item.offenseTitle}
                          </div>
                        </td>
                        <td className="max-w-[155px] px-2.5 py-2.5">
                          <div
                            className="truncate font-medium text-slate-900"
                            title={item.accused?.fullName || '-'}
                          >
                            {item.accused?.fullName || '-'}
                          </div>
                          <div className="mt-0.5 truncate">
                            <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                              {item.licensePlate}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                          {formatCurrency(item.fineAmount)}
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-2.5">
                          <StatusBadge status={item.status} compact />
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-2.5 text-right">
                          <Link
                            to={`/cases/${item.id}`}
                            className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-police-900 shadow-2xs transition hover:border-police-700 hover:bg-police-900 hover:text-white"
                          >
                            เปิด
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

          <TablePagination
            page={recentCasesPage?.meta.page ?? recentPage}
            totalPages={recentCasesPage?.meta.totalPages ?? 1}
            total={recentCasesPage?.meta.total ?? data.totalCases}
            pageSize={recentPageSize}
            pageSizeOptions={[5, 10, 20]}
            onPageChange={setRecentPage}
            onPageSizeChange={(nextSize) => {
              setRecentPageSize(nextSize);
              setRecentPage(1);
            }}
            itemLabel="สำนวน"
          />
        </section>
      </div>
    </div>
  );
}
