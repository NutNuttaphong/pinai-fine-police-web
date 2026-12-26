import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  FileText,
  Gavel,
} from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import { DashboardSummary } from '../../shared/types/domain';
import { StatusBadge } from '../../shared/components/StatusBadge';
import {
  formatCurrency,
  formatThaiDate,
  getDaysRemaining,
} from '../../shared/utils/format';

export function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => apiFetch<DashboardSummary>('/dashboard/summary'),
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

  const kpis = [
    {
      label: 'สำนวนพินัยทั้งหมด',
      value: `${data.totalCases} สำนวน`,
      sub: `ระหว่างดำเนินการ ${awaitingAction} สำนวน`,
      icon: FileText,
      tone: 'bg-police-900 text-white',
    },
    {
      label: 'ออกคำสั่งปรับ / ผ่อนชำระ',
      value: `${(data.statusCounts.ORDER_ISSUED ?? 0) + (data.statusCounts.INSTALLMENT_ACTIVE ?? 0)} สำนวน`,
      sub: `มูลค่าค่าปรับรวม ${formatCurrency(data.totalFineAmount)}`,
      icon: Clock,
      tone: 'bg-amber-50 text-amber-800 border border-amber-200',
    },
    {
      label: 'ชำระครบ / ยุติเรื่องแล้ว',
      value: `${(data.statusCounts.PAID_CLOSED ?? 0) + (data.statusCounts.DISMISSED ?? 0)} สำนวน`,
      sub: `ยอดจัดเก็บแล้ว ${formatCurrency(data.totalCollectedAmount)}`,
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    },
    {
      label: 'ส่งสำนวนอัยการ (ม.23)',
      value: `${data.statusCounts.REFERRED_PROSECUTOR ?? 0} สำนวน`,
      sub: `รออนุมัติส่งอัยการ ${data.statusCounts.PENDING_PROSECUTION_APPROVAL ?? 0} • เร่งด่วน ${data.urgentCases.length}`,
      icon: Gavel,
      tone: 'bg-rose-50 text-rose-800 border border-rose-200',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-police-900 sm:text-2xl">
            แดชบอร์ดภาพรวมสำนวนพินัยจราจร
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            ติดตามสถานะสำนวน กรอบเวลาชี้แจง 30 วัน และยอดจัดเก็บค่าปรับเป็นพินัย
          </p>
        </div>
        <Link
          to="/cases"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-police-900 shadow-xs transition hover:bg-slate-50"
        >
          ดูทะเบียนสำนวนทั้งหมด
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const isDark = kpi.tone.includes('bg-police-900');
          return (
            <div
              key={kpi.label}
              className={`rounded-xl p-5 shadow-xs ${kpi.tone}`}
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
                  isDark ? 'text-gold-400' : 'opacity-75'
                }`}
              >
                {kpi.sub}
              </div>
            </div>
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
                const isOverdue = u.alertType === 'PAYMENT_OVERDUE';
                return (
                  <Link
                    key={u.id}
                    to={`/cases/${u.id}`}
                    className={`block rounded-lg border p-3 transition hover:shadow-xs ${
                      isOverdue
                        ? 'border-rose-200 bg-rose-50/60 hover:bg-rose-50'
                        : 'border-amber-200 bg-amber-50/60 hover:bg-amber-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-900">{u.caseNumber}</span>
                      <span
                        className={isOverdue ? 'text-rose-700' : 'text-amber-800'}
                      >
                        {isOverdue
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
                      ครบกำหนด: {formatThaiDate(u.dueDate)}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Cases */}
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Banknote className="h-5 w-5 text-police-700" />
              <h2 className="text-base font-semibold text-slate-900">
                สำนวนที่มีความเคลื่อนไหวล่าสุด
              </h2>
            </div>
            <Link
              to="/cases"
              className="text-xs font-medium text-police-700 hover:underline"
            >
              ทั้งหมด
            </Link>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500">
                  <th className="py-2.5 pr-3 font-medium">เลขสำนวน</th>
                  <th className="py-2.5 pr-3 font-medium">ผู้ถูกกล่าวหา / ทะเบียน</th>
                  <th className="py-2.5 pr-3 font-medium">ค่าปรับ</th>
                  <th className="py-2.5 font-medium">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentCases.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3">
                      <Link
                        to={`/cases/${item.id}`}
                        className="font-semibold text-police-900 hover:underline"
                      >
                        {item.caseNumber}
                      </Link>
                      <div className="text-xs text-slate-500 line-clamp-1">
                        {item.offenseTitle}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="text-slate-900">{item.accusedName}</div>
                      <div className="text-xs text-slate-500">
                        {item.licensePlate}
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-medium text-slate-900">
                      {formatCurrency(item.fineAmount)}
                    </td>
                    <td className="py-3">
                      <StatusBadge status={item.status} compact />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
