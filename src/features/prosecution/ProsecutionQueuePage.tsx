import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FileWarning,
  Gavel,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import {
  FineCaseListItem,
  PaginatedCasesResponse,
} from '../../shared/types/domain';
import { ROLE_LABELS } from '../../shared/constants/domain';
import { hasPermission } from '../../shared/constants/permissions';
import { StatusBadge } from '../../shared/components/StatusBadge';
import { TablePagination } from '../../shared/components/TablePagination';
import { useDebounce } from '../../shared/hooks/useDebounce';
import { formatCurrency, formatThaiDate } from '../../shared/utils/format';
import { useAuth } from '../auth/AuthContext';

type QueueTab = 'ALL' | 'PENDING' | 'CANDIDATES' | 'REFERRED';

function getApprovalProgress(item: FineCaseListItem) {
  const steps = item.approvalSteps ?? [];
  if (steps.length === 0) {
    return {
      text: 'ยังไม่เริ่มขั้นตอนอนุมัติ',
      ready: false,
      approvedCount: 0,
      pendingStepOrder: null as number | null,
    };
  }
  const latestRound = Math.max(...steps.map((s) => s.round));
  const latest = steps.filter((s) => s.round === latestRound);
  const approvedCount = latest.filter((s) => s.status === 'APPROVED').length;
  const pendingStep = latest.find((s) => s.status === 'PENDING');

  if (approvedCount >= 3) {
    return {
      text: 'อนุมัติครบ 3/3 ขั้น — พร้อมนำส่งอัยการ',
      ready: true,
      approvedCount: 3,
      pendingStepOrder: null as number | null,
    };
  }
  if (pendingStep) {
    return {
      text: `ขั้นที่ ${pendingStep.stepOrder}/3 รอ${ROLE_LABELS[pendingStep.requiredRole]}`,
      ready: false,
      approvedCount,
      pendingStepOrder: pendingStep.stepOrder,
    };
  }
  return {
    text: `อนุมัติแล้ว ${approvedCount}/3 ขั้น`,
    ready: false,
    approvedCount,
    pendingStepOrder: null as number | null,
  };
}

export function ProsecutionQueuePage() {
  const { user } = useAuth();
  const canRequestProsecution = hasPermission(
    user?.role,
    'PROSECUTION_REQUEST',
  );
  const canApproveStep2 = hasPermission(
    user?.role,
    'PROSECUTION_APPROVE_STEP_2',
  );
  const canApproveStep3 = hasPermission(
    user?.role,
    'PROSECUTION_APPROVE_STEP_3',
  );
  const canReferProsecutor = hasPermission(user?.role, 'PROSECUTION_REFER');
  const canAccessQueue =
    canRequestProsecution ||
    canApproveStep2 ||
    canApproveStep3 ||
    canReferProsecutor;

  const [activeTab, setActiveTab] = useState<QueueTab>('ALL');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 300);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const buildQs = (status: string, reqPage: number, reqLimit: number) => {
    const p = new URLSearchParams({
      status,
      page: String(reqPage),
      limit: String(reqLimit),
    });
    if (debouncedSearch) p.set('search', debouncedSearch);
    return p.toString();
  };

  const pendingReqPage = activeTab === 'PENDING' ? page : 1;
  const pendingReqLimit = activeTab === 'PENDING' ? pageSize : 50;
  const referredReqPage = activeTab === 'REFERRED' ? page : 1;
  const referredReqLimit = activeTab === 'REFERRED' ? pageSize : 50;

  const {
    data: pendingApproval,
    isLoading: loadingPending,
    isFetching: fetchingPending,
  } = useQuery({
    queryKey: [
      'cases-prosecution-pending',
      debouncedSearch,
      pendingReqPage,
      pendingReqLimit,
    ],
    queryFn: () =>
      apiFetch<PaginatedCasesResponse>(
        `/cases?${buildQs('PENDING_PROSECUTION_APPROVAL', pendingReqPage, pendingReqLimit)}`,
      ),
    enabled: canAccessQueue,
    placeholderData: (prev) => prev,
  });

  const {
    data: orderIssued,
    isLoading: loadingOrder,
    isFetching: fetchingOrder,
  } = useQuery({
    queryKey: ['cases-prosecution-candidates', debouncedSearch],
    queryFn: () =>
      apiFetch<PaginatedCasesResponse>(
        `/cases?${buildQs('ORDER_ISSUED', 1, 50)}`,
      ),
    enabled: canAccessQueue,
    placeholderData: (prev) => prev,
  });

  const {
    data: installmentActive,
    isLoading: loadingInstallment,
    isFetching: fetchingInstallment,
  } = useQuery({
    queryKey: ['cases-prosecution-installments', debouncedSearch],
    queryFn: () =>
      apiFetch<PaginatedCasesResponse>(
        `/cases?${buildQs('INSTALLMENT_ACTIVE', 1, 50)}`,
      ),
    enabled: canAccessQueue,
    placeholderData: (prev) => prev,
  });

  const {
    data: referred,
    isLoading: loadingReferred,
    isFetching: fetchingReferred,
  } = useQuery({
    queryKey: [
      'cases-prosecution-referred',
      debouncedSearch,
      referredReqPage,
      referredReqLimit,
    ],
    queryFn: () =>
      apiFetch<PaginatedCasesResponse>(
        `/cases?${buildQs('REFERRED_PROSECUTOR', referredReqPage, referredReqLimit)}`,
      ),
    enabled: canAccessQueue,
    placeholderData: (prev) => prev,
  });

  const pendingItems = pendingApproval?.items ?? [];
  const candidateItems = [
    ...(orderIssued?.items ?? []),
    ...(installmentActive?.items ?? []),
  ];
  const referredItems = referred?.items ?? [];

  const pendingCount = pendingApproval?.meta.total ?? 0;
  const candidateCount =
    (orderIssued?.meta.total ?? 0) + (installmentActive?.meta.total ?? 0);
  const referredCount = referred?.meta.total ?? 0;
  const totalCount = pendingCount + candidateCount + referredCount;

  const readyToReferCount = pendingItems.filter(
    (c) => getApprovalProgress(c).ready,
  ).length;

  const mergedAllRows: Array<{
    item: FineCaseListItem;
    group: 'PENDING' | 'CANDIDATES' | 'REFERRED';
  }> = [
    ...pendingItems.map((item) => ({ item, group: 'PENDING' as const })),
    ...candidateItems.map((item) => ({ item, group: 'CANDIDATES' as const })),
    ...referredItems.map((item) => ({ item, group: 'REFERRED' as const })),
  ];

  const mergedCandidateRows = candidateItems.map((item) => ({
    item,
    group: 'CANDIDATES' as const,
  }));

  let visibleRows: Array<{
    item: FineCaseListItem;
    group: 'PENDING' | 'CANDIDATES' | 'REFERRED';
  }> = [];
  let paginationTotal = 0;
  let paginationTotalPages = 1;

  if (activeTab === 'PENDING') {
    visibleRows = pendingItems.map((item) => ({
      item,
      group: 'PENDING' as const,
    }));
    paginationTotal = pendingCount;
    paginationTotalPages = Math.max(1, pendingApproval?.meta.totalPages ?? 1);
  } else if (activeTab === 'REFERRED') {
    visibleRows = referredItems.map((item) => ({
      item,
      group: 'REFERRED' as const,
    }));
    paginationTotal = referredCount;
    paginationTotalPages = Math.max(1, referred?.meta.totalPages ?? 1);
  } else if (activeTab === 'CANDIDATES') {
    paginationTotal = mergedCandidateRows.length;
    paginationTotalPages = Math.max(
      1,
      Math.ceil(mergedCandidateRows.length / pageSize),
    );
    const start = (Math.min(page, paginationTotalPages) - 1) * pageSize;
    visibleRows = mergedCandidateRows.slice(start, start + pageSize);
  } else {
    paginationTotal = mergedAllRows.length;
    paginationTotalPages = Math.max(
      1,
      Math.ceil(mergedAllRows.length / pageSize),
    );
    const start = (Math.min(page, paginationTotalPages) - 1) * pageSize;
    visibleRows = mergedAllRows.slice(start, start + pageSize);
  }

  const effectivePage = Math.min(page, paginationTotalPages);

  const isLoading =
    loadingPending || loadingOrder || loadingInstallment || loadingReferred;
  const isFetching =
    fetchingPending || fetchingOrder || fetchingInstallment || fetchingReferred;

  const handleSelectTab = (nextTab: QueueTab) => {
    setActiveTab(nextTab);
    setPage(1);
  };

  if (!canAccessQueue) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
        บทบาทของท่านไม่มีสิทธิ์เข้าถึงคิวอนุมัติและนำส่งสำนวนพนักงานอัยการ (ม.23) — หน้านี้สงวนสิทธิ์เฉพาะพนักงานเจ้าหน้าที่ หัวหน้างานจราจร และผู้กำกับการสถานีตำรวจ
      </div>
    );
  }

  const toggleCardFilter = (tab: Exclude<QueueTab, 'ALL'>) => {
    handleSelectTab(activeTab === tab ? 'ALL' : tab);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 h-11 w-1.5 shrink-0 bg-police-900" />
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold text-black sm:text-2xl">
              <Gavel className="h-5 w-5 text-crimson-600" />
              คิวอนุมัติและนำส่งสำนวนพนักงานอัยการ (มาตรา 23)
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
              <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                1. พนักงานเจ้าหน้าที่เสนอ
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                2. หัวหน้างานจราจรอนุมัติ
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                3. ผู้กำกับการสถานีอนุมัติ
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="rounded bg-rose-50 px-2 py-0.5 font-semibold text-crimson-700">
                นำส่งพนักงานอัยการ (ม.23)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Summary & Quick-Filter Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => toggleCardFilter('PENDING')}
          className={`group rounded-xl border bg-white p-4 text-left transition ${
            activeTab === 'PENDING'
              ? 'border-indigo-500 ring-2 ring-indigo-500/20'
              : 'border-slate-200 hover:border-indigo-300'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-slate-500">
                อยู่ระหว่างอนุมัติตามลำดับขั้น
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold tabular-nums text-police-950">
                  {pendingCount}
                </span>
                <span className="text-xs text-slate-500">สำนวน</span>
              </div>
            </div>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
            <span>
              {readyToReferCount > 0
                ? `อนุมัติครบพร้อมส่ง ${readyToReferCount} สำนวน`
                : 'รอตรวจสอบและลงนามตามขั้น'}
            </span>
            <span className="font-semibold text-indigo-700 group-hover:underline">
              {activeTab === 'PENDING' ? 'แสดงทั้งหมด' : 'กรองดู'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggleCardFilter('CANDIDATES')}
          className={`group rounded-xl border bg-white p-4 text-left transition ${
            activeTab === 'CANDIDATES'
              ? 'border-amber-500 ring-2 ring-amber-500/20'
              : 'border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-slate-500">
                ออก พหน.2-1 แล้ว — รอเสนอส่งอัยการ
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold tabular-nums text-amber-700">
                  {candidateCount}
                </span>
                <span className="text-xs text-slate-500">สำนวน</span>
              </div>
            </div>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <FileWarning className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
            <span>คำสั่งปรับค้างชำระ / อยู่ระหว่างผ่อนชำระ</span>
            <span className="font-semibold text-amber-700 group-hover:underline">
              {activeTab === 'CANDIDATES' ? 'แสดงทั้งหมด' : 'กรองดู'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggleCardFilter('REFERRED')}
          className={`group rounded-xl border bg-white p-4 text-left transition ${
            activeTab === 'REFERRED'
              ? 'border-crimson-600 ring-2 ring-crimson-600/20'
              : 'border-slate-200 hover:border-rose-300'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-slate-500">
                นำส่งพนักงานอัยการแล้ว (ม.23)
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold tabular-nums text-crimson-700">
                  {referredCount}
                </span>
                <span className="text-xs text-slate-500">สำนวน</span>
              </div>
            </div>
            <div className="rounded-lg bg-rose-50 p-2 text-crimson-600">
              <Send className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
            <span>ออกเลขหนังสือนำส่งและชุดสำนวน พน. 4-1 แล้ว</span>
            <span className="font-semibold text-crimson-700 group-hover:underline">
              {activeTab === 'REFERRED' ? 'แสดงทั้งหมด' : 'กรองดู'}
            </span>
          </div>
        </button>
      </div>

      {/* Unified Table List Workspace with Full Pagination */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {/* Tabs + Search Bar */}
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: 'ทั้งหมด', count: totalCount },
                { id: 'PENDING', label: 'รออนุมัติ', count: pendingCount },
                { id: 'CANDIDATES', label: 'รอเสนอส่ง', count: candidateCount },
                { id: 'REFERRED', label: 'ส่งอัยการแล้ว', count: referredCount },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-police-900 text-white shadow-2xs'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[11px] tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ค้นหาเลขสำนวน, ทะเบียน, ชื่อ..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-9 text-sm focus:border-police-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Structured Enterprise Table List */}
        <div
          className={`overflow-x-auto transition-opacity ${
            isFetching && !isLoading ? 'opacity-70' : 'opacity-100'
          }`}
        >
          <table className="w-full min-w-[900px] table-fixed border-collapse text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-100/90 text-[11px] font-semibold tracking-wide text-slate-600">
              <tr>
                <th className="w-12 px-3 py-3 text-center">#</th>
                <th className="w-[21%] px-3.5 py-3">เลขสำนวน / อ้างอิง</th>
                <th className="w-[24%] px-3.5 py-3">ผู้ถูกกล่าวหา / ทะเบียนรถ</th>
                <th className="w-[27%] px-3.5 py-3">สถานะและความคืบหน้า</th>
                <th className="w-[12%] px-3.5 py-3 text-right">ยอดค่าปรับ</th>
                <th className="w-[14%] px-4 py-3 text-right">ดำเนินการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRows.map(({ item: c, group }, idx) => {
                const rowNo = (effectivePage - 1) * pageSize + idx + 1;
                const progress =
                  group === 'PENDING' ? getApprovalProgress(c) : null;
                const canReferThis = Boolean(
                  progress?.ready && canReferProsecutor,
                );
                const canApproveThis = Boolean(
                  progress &&
                    !progress.ready &&
                    ((progress.pendingStepOrder === 2 && canApproveStep2) ||
                      (progress.pendingStepOrder === 3 && canApproveStep3)),
                );
                const isOverdue =
                  group === 'CANDIDATES' &&
                  c.paymentDueAt &&
                  new Date(c.paymentDueAt).getTime() < Date.now();

                return (
                  <tr
                    key={`${group}-${c.id}`}
                    className="align-middle odd:bg-white even:bg-slate-50/40 transition hover:bg-sky-50/55"
                  >
                    {/* Col 0: Row # */}
                    <td className="px-3 py-2.5 text-center text-xs font-medium tabular-nums text-slate-400">
                      {rowNo}
                    </td>

                    {/* Col 1: Case Number & Reference */}
                    <td className="px-3.5 py-2.5">
                      <Link
                        to={`/cases/${c.id}`}
                        className="block truncate font-semibold text-police-900 hover:text-police-700 hover:underline"
                      >
                        {c.caseNumber}
                      </Link>
                      {group === 'REFERRED' && c.prosecutorRefNo ? (
                        <div className="mt-0.5 truncate font-mono text-[11px] text-crimson-700">
                          เลขส่ง {c.prosecutorRefNo}
                        </div>
                      ) : c.status === 'INSTALLMENT_ACTIVE' ? (
                        <div className="mt-0.5 text-[11px] font-medium text-orange-700">
                          อยู่ระหว่างแผนผ่อนชำระ
                        </div>
                      ) : c.ptmTicketNo ? (
                        <div className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                          ใบสั่ง {c.ptmTicketNo}
                        </div>
                      ) : null}
                    </td>

                    {/* Col 2: Accused & Vehicle */}
                    <td className="px-3.5 py-2.5">
                      <div className="truncate font-medium text-slate-900">
                        {c.accused?.fullName || '-'}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-500">
                        <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          {c.licensePlate}
                        </span>
                      </div>
                    </td>

                    {/* Col 3: Status / Progress */}
                    <td className="px-3.5 py-2.5">
                      {group === 'PENDING' && progress && (
                        <span
                          className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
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
                          <span className="truncate">{progress.text}</span>
                        </span>
                      )}

                      {group === 'CANDIDATES' && (
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isOverdue ? (
                              <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                                เลยกำหนด — พร้อมเสนอส่งอัยการ
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                                รอครบกำหนดชำระ (พหน.2-1)
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            ครบกำหนดชำระ:{' '}
                            <span
                              className={
                                isOverdue
                                  ? 'font-semibold text-rose-700'
                                  : 'font-medium text-slate-700'
                              }
                            >
                              {formatThaiDate(c.paymentDueAt)}
                            </span>
                          </div>
                        </div>
                      )}

                      {group === 'REFERRED' && (
                        <div className="space-y-0.5">
                          <StatusBadge status={c.status} compact />
                          <div className="text-[11px] text-slate-500">
                            นำส่งสำนวนแล้วตามมาตรา 23
                          </div>
                        </div>
                      )}
                    </td>

                    {/* Col 4: Fine Amount */}
                    <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                      {formatCurrency(c.fineAmount)}
                    </td>

                    {/* Col 5: Action (Strict RBAC) */}
                    <td className="px-4 py-2.5 text-right">
                      {group === 'PENDING' && canReferThis ? (
                        <Link
                          to={`/cases/${c.id}`}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-crimson-700 px-2.5 py-1 text-xs font-semibold text-white shadow-2xs transition hover:bg-crimson-600"
                        >
                          นำส่งอัยการ
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : group === 'PENDING' && canApproveThis ? (
                        <Link
                          to={`/cases/${c.id}`}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-indigo-700 px-2.5 py-1 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-800"
                        >
                          พิจารณาอนุมัติ
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : group === 'CANDIDATES' && canRequestProsecution ? (
                        <Link
                          to={`/cases/${c.id}`}
                          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                            isOverdue
                              ? 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:border-indigo-300 hover:bg-indigo-100'
                              : 'border-slate-200 bg-white text-police-900 hover:border-indigo-300 hover:bg-indigo-50'
                          }`}
                        >
                          {isOverdue
                            ? 'เสนอขออนุมัติ'
                            : 'เสนอส่ง (ปฏิเสธ ม.23)'}
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <Link
                          to={`/cases/${c.id}`}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-police-900 shadow-2xs transition hover:border-police-700 hover:bg-police-900 hover:text-white"
                        >
                          ดูสำนวน
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}

              {!isLoading && visibleRows.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    {debouncedSearch
                      ? 'ไม่พบสำนวนที่ตรงกับคำค้นหา'
                      : 'ไม่มีรายการสำนวนในหมวดหมู่นี้'}
                  </td>
                </tr>
              )}

              {isLoading && visibleRows.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-slate-400"
                  >
                    กำลังโหลดข้อมูลคิวส่งอัยการ...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Always-Visible Full Pagination Bar */}
        <TablePagination
          page={effectivePage}
          totalPages={paginationTotalPages}
          total={paginationTotal}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
          itemLabel="สำนวน"
        />
      </section>
    </div>
  );
}
