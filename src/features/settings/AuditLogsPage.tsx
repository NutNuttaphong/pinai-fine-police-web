import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Download, Eye, History, RotateCcw, Search } from 'lucide-react';
import { apiFetch, downloadAuthenticatedFile } from '../../shared/api/http';
import {
  GlobalAuditLogItem,
  GlobalAuditLogsResponse,
} from '../../shared/types/domain';
import { ROLE_LABELS } from '../../shared/constants/domain';
import { hasPermission } from '../../shared/constants/permissions';
import { Modal } from '../../shared/components/Modal';
import { TablePagination } from '../../shared/components/TablePagination';
import { useToast } from '../../shared/components/ToastContext';
import { useDebounce } from '../../shared/hooks/useDebounce';
import { formatThaiDateTime } from '../../shared/utils/format';
import { useAuth } from '../auth/AuthContext';

const ACTION_LABELS_TH: Record<string, string> = {
  AUTH_LOGIN: 'เข้าสู่ระบบ',
  AUTH_LOGOUT: 'ออกจากระบบ',
  AUTH_PASSWORD_CHANGED: 'เปลี่ยนรหัสผ่าน',
  AUTH_REFRESH_REUSE_DETECTED: 'ตรวจพบ Refresh Token ถูกใช้ซ้ำ',
  CASE_CREATED: 'สร้างร่างสำนวน',
  CASE_UPDATED: 'แก้ไขข้อมูลสำนวน',
  CASE_BATCH_IMPORTED: 'นำเข้าสำนวนแบบกลุ่ม (CSV)',
  CASES_CSV_EXPORTED: 'ส่งออกทะเบียนสำนวน (CSV)',
  NOTICE_PHN1_ISSUED: 'ออกหนังสือแจ้งข้อกล่าวหา พหน.1',
  EXPLANATION_RECORDED: 'บันทึกคำชี้แจง',
  CITIZEN_EXPLANATION_SUBMITTED: 'ประชาชนยื่นคำชี้แจงออนไลน์',
  CITIZEN_EVIDENCE_UPLOADED: 'ประชาชนแนบภาพหลักฐานออนไลน์',
  CITIZEN_INSTALLMENT_REQUESTED: 'ประชาชนยื่นคำร้องขอผ่อนชำระ',
  EVIDENCE_PHOTOS_UPLOADED: 'อัปโหลดภาพถ่ายหลักฐาน',
  EVIDENCE_PHOTO_DELETED: 'ลบภาพถ่ายหลักฐาน',
  ORDER_PHN2_1_ISSUED: 'ออกคำสั่งปรับ พหน.2-1',
  CASE_DISMISSED: 'สั่งยุติเรื่อง',
  ORDER_REVOKED_DISMISSED: 'เพิกถอนคำสั่งปรับ / สั่งยุติเรื่อง (ผกก.)',
  CASE_CANCELLED: 'ยกเลิกสำนวนร่าง',
  DOCUMENT_DELIVERY_RECORDED: 'บันทึกวันที่รับเอกสาร (ใบตอบรับ ป.133 ก.)',
  CASE_RETURNED_FOR_REVISION: 'ส่งกลับสำนวนเพื่อแก้ไข',
  CASE_REVISION_RESUBMITTED: 'ส่งพิจารณาใหม่หลังแก้ไข',
  PAYMENT_COMPLETED: 'รับชำระครบปิดคดี',
  PAYMENT_INSTALLMENT_RECORDED: 'รับชำระงวดผ่อนชำระ',
  INSTALLMENT_PLAN_APPROVED: 'อนุมัติแผนผ่อนชำระ',
  INSTALLMENT_PLAN_REJECTED: 'ไม่อนุมัติแผนผ่อนชำระ',
  PROSECUTION_APPROVAL_REQUESTED: 'เสนอขออนุมัติส่งอัยการ (ขั้น 1)',
  PROSECUTION_APPROVAL_STEP_2_APPROVED: 'อนุมัติส่งอัยการ (ขั้น 2)',
  PROSECUTION_APPROVAL_STEP_2_REJECTED: 'ตีกลับแก้ไขส่งอัยการ (ขั้น 2)',
  PROSECUTION_APPROVAL_STEP_3_APPROVED: 'อนุมัติส่งอัยการ (ขั้น 3)',
  PROSECUTION_APPROVAL_STEP_3_REJECTED: 'ตีกลับแก้ไขส่งอัยการ (ขั้น 3)',
  CASE_REFERRED_PROSECUTOR: 'นำส่งสำนวนพนักงานอัยการ ม.23',
  PII_NATIONAL_ID_REVEALED: 'เปิดดูเลขบัตร ปชช. ฉบับเต็ม (PDPA)',
  DOCUMENT_REISSUED: 'ออกเอกสารฉบับปรับปรุง (v2+)',
  USER_CREATED: 'เพิ่มบัญชีเจ้าหน้าที่',
  USER_UPDATED: 'แก้ไขบัญชีเจ้าหน้าที่',
  USER_DELETED: 'ลบบัญชีเจ้าหน้าที่',
  STATION_CREATED: 'เพิ่มสถานีตำรวจ',
  STATION_UPDATED: 'แก้ไขสถานีตำรวจ',
  STATION_DELETED: 'ลบสถานีตำรวจ',
  OFFENSE_CREATED: 'เพิ่มฐานความผิด',
  OFFENSE_UPDATED: 'แก้ไขฐานความผิด',
  OFFENSE_DELETED: 'ลบฐานความผิด',
  OFFENSE_CATALOG_CREATED: 'เพิ่มฐานความผิดในบัญชีมาตรฐาน',
  OFFENSE_CATALOG_UPDATED: 'แก้ไขฐานความผิดในบัญชีมาตรฐาน',
  OFFENSE_CATALOG_DELETED: 'ลบฐานความผิดในบัญชีมาตรฐาน',
  CASE_SEEDED_NOTICE_ISSUED: 'ข้อมูลตั้งต้น: ออก พหน.1',
};

function formatPrettyJson(raw: string | null): string {
  if (!raw) return '-';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function AuditLogsPage() {
  const { user } = useAuth();
  const canViewAudit = hasPermission(user?.role, 'AUDIT_VIEW');
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 300);
  const [action, setAction] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [exporting, setExporting] = useState(false);
  const [inspectLog, setInspectLog] = useState<GlobalAuditLogItem | null>(null);

  const params = new URLSearchParams();
  if (debouncedSearch) params.set('search', debouncedSearch);
  if (action) params.set('action', action);
  if (dateFrom) params.set('dateFrom', dateFrom);
  if (dateTo) params.set('dateTo', dateTo);
  params.set('page', String(page));
  params.set('limit', String(pageSize));

  const { data, isLoading, error } = useQuery({
    queryKey: [
      'global-audit-logs',
      debouncedSearch,
      action,
      dateFrom,
      dateTo,
      page,
      pageSize,
    ],
    queryFn: () =>
      apiFetch<GlobalAuditLogsResponse>(`/audit-logs?${params.toString()}`),
    enabled: canViewAudit,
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
      showToast({
        type: 'success',
        title: 'ส่งออก Global Audit Log (CSV) เรียบร้อยแล้ว',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'ส่งออก Audit Log ไม่สำเร็จ',
        description:
          err instanceof Error ? err.message : 'กรุณาลองใหม่อีกครั้ง',
      });
    } finally {
      setExporting(false);
    }
  };

  if (!canViewAudit) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        เฉพาะผู้ดูแลระบบส่วนกลาง (ADMIN) และผู้กำกับการสถานีตำรวจ (ผกก.) เท่านั้นที่สามารถเข้าถึงบันทึกการตรวจสอบย้อนหลังได้
      </div>
    );
  }

  const isGlobalScope = user?.role === 'ADMIN';

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="h-11 w-1.5 shrink-0 bg-police-900" />
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold text-black">
              <History className="h-5 w-5 text-police-900" />
              {isGlobalScope
                ? 'Global Audit Log (บันทึกการตรวจสอบย้อนหลังทั้งระบบ)'
                : `บันทึกตรวจสอบภายในสถานี (${user?.stationName})`}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {isGlobalScope
                ? 'ติดตามทุกการเข้าสู่ระบบ การเปลี่ยนแปลงสถานะสำนวน การอนุมัติ การเปิดดูข้อมูล PDPA และการจัดการสิทธิ์ผู้ใช้งานทั่วประเทศ'
                : 'ติดตามประวัติการดำเนินการ การเปิดดูข้อมูล PDPA และการยกเลิก/เพิกถอนสำนวนภายในสถานีตำรวจของท่าน'}
            </p>
          </div>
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
                {ACTION_LABELS_TH[act] ? `${ACTION_LABELS_TH[act]} (${act})` : act}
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
        {(search || action || dateFrom || dateTo) && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setAction('');
                setDateFrom('');
                setDateTo('');
                setPage(1);
              }}
              className="inline-flex items-center gap-1 rounded border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ล้างตัวกรอง
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error instanceof Error
            ? error.message
            : 'ไม่สามารถโหลดข้อมูล Audit Log ได้ กรุณาตรวจสอบตัวกรองและลองใหม่อีกครั้ง'}
        </div>
      )}

      {/* Table List + Pagination */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-100/90 text-[11px] font-semibold tracking-wide text-slate-600">
              <tr>
                <th className="w-11 px-3 py-3 text-center">#</th>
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
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    กำลังโหลดประวัติ Audit Log...
                  </td>
                </tr>
              ) : !data || data.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    ไม่พบรายการ Audit Log ตามเงื่อนไข
                  </td>
                </tr>
              ) : (
                data.items.map((log, idx) => {
                  const rowNo = (page - 1) * pageSize + idx + 1;
                  return (
                    <tr
                      key={log.id}
                      className="align-middle odd:bg-white even:bg-slate-50/40 transition hover:bg-sky-50/55"
                    >
                      <td className="px-3 py-2.5 text-center text-xs font-medium tabular-nums text-slate-400">
                        {rowNo}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-600">
                        {formatThaiDateTime(log.createdAt)}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-police-900">
                          {ACTION_LABELS_TH[log.action] || log.action}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {log.action}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        {log.actor ? (
                          <>
                            <div className="font-medium text-slate-900">
                              {log.actor.rank} {log.actor.fullName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {log.actor.officerCode} •{' '}
                              {ROLE_LABELS[log.actor.role]}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="font-medium text-violet-900">
                              ประชาชนผู้ถูกกล่าวหา
                            </div>
                            <div className="text-[11px] text-violet-600">
                              Citizen Portal
                            </div>
                          </>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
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
                      <td className="max-w-xs px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-mono text-[11px] text-slate-600">
                            {log.afterJson || log.beforeJson || '-'}
                          </span>
                          {(log.afterJson || log.beforeJson) && (
                            <button
                              type="button"
                              onClick={() => setInspectLog(log)}
                              className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-police-900 hover:border-police-900"
                            >
                              <Eye className="h-3 w-3" />
                              ดู
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                        {log.ipAddress || '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {data && (
          <TablePagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50]}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
            itemLabel="รายการ"
          />
        )}
      </div>

      {/* Readable Before/After Diff Modal */}
      <Modal
        open={inspectLog !== null}
        onClose={() => setInspectLog(null)}
        title={`รายละเอียด Audit Log: ${
          inspectLog
            ? ACTION_LABELS_TH[inspectLog.action] || inspectLog.action
            : ''
        }`}
        maxWidthClass="max-w-2xl"
      >
        {inspectLog && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
              <div>
                <div className="text-slate-500">ผู้ดำเนินการ</div>
                <div className="font-semibold text-slate-900">
                  {inspectLog.actor
                    ? `${inspectLog.actor.rank} ${inspectLog.actor.fullName} (${inspectLog.actor.officerCode})`
                    : 'ประชาชนผู้ถูกกล่าวหา (Citizen Portal)'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">วันเวลา / IP</div>
                <div className="font-mono text-slate-800">
                  {formatThaiDateTime(inspectLog.createdAt)} •{' '}
                  {inspectLog.ipAddress || '-'}
                </div>
              </div>
            </div>
            {inspectLog.beforeJson && (
              <div>
                <div className="mb-1 font-semibold text-slate-700">
                  ข้อมูลก่อนเปลี่ยนแปลง (Before)
                </div>
                <pre className="max-h-48 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] text-slate-100">
                  {formatPrettyJson(inspectLog.beforeJson)}
                </pre>
              </div>
            )}
            {inspectLog.afterJson && (
              <div>
                <div className="mb-1 font-semibold text-slate-700">
                  ข้อมูลหลังเปลี่ยนแปลง (After)
                </div>
                <pre className="max-h-60 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] text-emerald-200">
                  {formatPrettyJson(inspectLog.afterJson)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
