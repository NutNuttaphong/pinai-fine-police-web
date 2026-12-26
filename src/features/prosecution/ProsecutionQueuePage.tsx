import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FileWarning,
  Gavel,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import {
  FineCaseListItem,
  PaginatedCasesResponse,
} from '../../shared/types/domain';
import { ROLE_LABELS } from '../../shared/constants/domain';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { formatCurrency, formatThaiDate } from '../../shared/utils/format';

function getApprovalProgressLabel(item: FineCaseListItem) {
  const steps = item.approvalSteps ?? [];
  if (steps.length === 0) {
    return { text: 'ยังไม่เริ่มขั้นตอนอนุมัติ', ready: false };
  }
  const latestRound = Math.max(...steps.map((s) => s.round));
  const latest = steps.filter((s) => s.round === latestRound);
  const approvedCount = latest.filter((s) => s.status === 'APPROVED').length;
  const pendingStep = latest.find((s) => s.status === 'PENDING');

  if (approvedCount >= 3) {
    return { text: 'อนุมัติครบ 3/3 ขั้น — พร้อมนำส่งอัยการ', ready: true };
  }
  if (pendingStep) {
    return {
      text: `ขั้นที่ ${pendingStep.stepOrder}/3 รอ${ROLE_LABELS[pendingStep.requiredRole]}`,
      ready: false,
    };
  }
  return { text: `อนุมัติแล้ว ${approvedCount}/3 ขั้น`, ready: false };
}

export function ProsecutionQueuePage() {
  const { data: pendingApproval } = useQuery({
    queryKey: ['cases-prosecution-pending'],
    queryFn: () =>
      apiFetch<PaginatedCasesResponse>(
        '/cases?status=PENDING_PROSECUTION_APPROVAL&limit=25',
      ),
  });

  const { data: orderIssued } = useQuery({
    queryKey: ['cases-prosecution-candidates'],
    queryFn: () =>
      apiFetch<PaginatedCasesResponse>('/cases?status=ORDER_ISSUED&limit=25'),
  });

  const { data: installmentActive } = useQuery({
    queryKey: ['cases-prosecution-installments'],
    queryFn: () =>
      apiFetch<PaginatedCasesResponse>(
        '/cases?status=INSTALLMENT_ACTIVE&limit=25',
      ),
  });

  const { data: referred } = useQuery({
    queryKey: ['cases-prosecution-referred'],
    queryFn: () =>
      apiFetch<PaginatedCasesResponse>(
        '/cases?status=REFERRED_PROSECUTOR&limit=25',
      ),
  });

  const pendingCount = pendingApproval?.meta.total ?? 0;
  const candidateItems = [
    ...(orderIssued?.items ?? []),
    ...(installmentActive?.items ?? []),
  ];
  const candidateCount =
    (orderIssued?.meta.total ?? 0) + (installmentActive?.meta.total ?? 0);
  const referredCount = referred?.meta.total ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-police-900 sm:text-2xl">
          <Gavel className="h-6 w-6 text-rose-700" />
          คิวอนุมัติและนำส่งสำนวนพนักงานอัยการ (มาตรา 23)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          ทุกสำนวนต้องผ่านการอนุมัติตามลำดับขั้น (1) พนักงานเจ้าหน้าที่ → (2) หัวหน้างานจราจร → (3) ผู้กำกับการสถานีตำรวจ จึงจะสามารถนำส่งอัยการได้
        </p>
      </div>

      {/* Section 1: Pending multi-level approval */}
      <section className="overflow-hidden rounded-xl border border-indigo-200 bg-white shadow-xs">
        <div className="flex items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50/50 px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-police-900">
            <ShieldCheck className="h-5 w-5 shrink-0 text-indigo-600" />
            สำนวนอยู่ระหว่างการอนุมัติตามลำดับขั้น
          </h2>
          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
            {pendingCount} สำนวน
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600">
              <tr>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">
                  เลขสำนวน
                </th>
                <th className="whitespace-nowrap px-4 py-3 font-semibold">
                  ผู้ถูกกล่าวหา / ทะเบียนรถ
                </th>
                <th className="whitespace-nowrap px-4 py-3 font-semibold">
                  ความคืบหน้าการอนุมัติ
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                  ค่าปรับ
                </th>
                <th className="whitespace-nowrap px-5 py-3 text-right font-semibold">
                  ดำเนินการ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pendingApproval?.items.map((c) => {
                const progress = getApprovalProgressLabel(c);
                return (
                  <tr
                    key={c.id}
                    className="align-middle transition hover:bg-indigo-50/25"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <Link
                        to={`/cases/${c.id}`}
                        className="font-semibold text-police-900 hover:text-police-700 hover:underline"
                      >
                        {c.caseNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">
                        {c.accused?.fullName || '-'}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        ทะเบียน {c.licensePlate}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${
                          progress.ready
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {progress.ready ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                        )}
                        {progress.text}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                      {formatCurrency(c.fineAmount)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <Link
                        to={`/cases/${c.id}`}
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition ${
                          progress.ready
                            ? 'bg-rose-700 hover:bg-rose-800'
                            : 'bg-indigo-700 hover:bg-indigo-800'
                        }`}
                      >
                        {progress.ready ? 'นำส่งอัยการ' : 'พิจารณาอนุมัติ'}
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {pendingApproval && pendingApproval.items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    ไม่มีสำนวนรออนุมัติตามลำดับขั้นในขณะนี้
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Candidates ready to request approval */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <FileWarning className="h-5 w-5 shrink-0 text-amber-600" />
            สำนวนออกคำสั่ง พหน.2-1 แล้ว — รอเสนอขออนุมัติส่งอัยการ
          </h2>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
            {candidateCount} สำนวน
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600">
              <tr>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">
                  เลขสำนวน
                </th>
                <th className="whitespace-nowrap px-4 py-3 font-semibold">
                  ผู้ถูกกล่าวหา / ทะเบียนรถ
                </th>
                <th className="whitespace-nowrap px-4 py-3 font-semibold">
                  ครบกำหนดชำระ
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                  ยอดค่าปรับ
                </th>
                <th className="whitespace-nowrap px-5 py-3 text-right font-semibold">
                  ดำเนินการ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {candidateItems.map((c) => {
                const isOverdue =
                  c.paymentDueAt &&
                  new Date(c.paymentDueAt).getTime() < Date.now();
                return (
                  <tr
                    key={c.id}
                    className="align-middle transition hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <Link
                        to={`/cases/${c.id}`}
                        className="font-semibold text-police-900 hover:text-police-700 hover:underline"
                      >
                        {c.caseNumber}
                      </Link>
                      {c.status === 'INSTALLMENT_ACTIVE' && (
                        <div className="mt-0.5 text-[11px] font-medium text-orange-700">
                          แผนผ่อนชำระ
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">
                        {c.accused?.fullName || '-'}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        ทะเบียน {c.licensePlate}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`font-medium ${
                          isOverdue ? 'text-rose-700' : 'text-amber-700'
                        }`}
                      >
                        {formatThaiDate(c.paymentDueAt)}
                      </span>
                      {isOverdue && (
                        <span className="ml-2 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">
                          เลยกำหนด
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                      {formatCurrency(c.fineAmount)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <Link
                        to={`/cases/${c.id}`}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-800 transition hover:border-indigo-300 hover:bg-indigo-100"
                      >
                        เปิดสำนวน / เสนอขออนุมัติ
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {orderIssued && installmentActive && candidateItems.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    ไม่มีสำนวนค้างรอเสนอขออนุมัติ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Already referred */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Send className="h-5 w-5 shrink-0 text-rose-600" />
            สำนวนที่ส่งพนักงานอัยการแล้ว
          </h2>
          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
            {referredCount} สำนวน
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-600">
              <tr>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">
                  เลขสำนวน
                </th>
                <th className="whitespace-nowrap px-4 py-3 font-semibold">
                  เลขหนังสือนำส่งอัยการ
                </th>
                <th className="whitespace-nowrap px-4 py-3 font-semibold">
                  ผู้ถูกกล่าวหา / ทะเบียนรถ
                </th>
                <th className="whitespace-nowrap px-4 py-3 font-semibold">
                  สถานะ
                </th>
                <th className="whitespace-nowrap px-5 py-3 text-right font-semibold">
                  รายละเอียด
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {referred?.items.map((c) => (
                <tr
                  key={c.id}
                  className="align-middle transition hover:bg-slate-50"
                >
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <Link
                      to={`/cases/${c.id}`}
                      className="font-semibold text-police-900 hover:text-police-700 hover:underline"
                    >
                      {c.caseNumber}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-medium text-slate-700">
                    {c.prosecutorRefNo || '-'}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-slate-900">
                      {c.accused?.fullName || '-'}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      ทะเบียน {c.licensePlate}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <StatusBadge status={c.status} compact />
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <Link
                      to={`/cases/${c.id}`}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-police-900 transition hover:border-police-700 hover:bg-police-900 hover:text-white"
                    >
                      ดูสำนวน
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
              {referred && referred.items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    ยังไม่มีสำนวนที่นำส่งพนักงานอัยการ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
