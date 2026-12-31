import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  CheckCircle2,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { z } from 'zod';
import { apiFetch } from '../../shared/api/http';
import {
  OfficerDirectoryItem,
  PoliceStation,
  UserRole,
} from '../../shared/types/domain';
import { ROLE_LABELS } from '../../shared/constants/domain';
import { hasPermission } from '../../shared/constants/permissions';
import { Modal } from '../../shared/components/Modal';
import { TablePagination } from '../../shared/components/TablePagination';
import { useToast } from '../../shared/components/ToastContext';
import { useDebounce } from '../../shared/hooks/useDebounce';
import { useAuth } from '../auth/AuthContext';

const ALL_ROLES: UserRole[] = [
  'OFFICER',
  'SUPERVISOR',
  'COMMANDER',
  'FINANCE',
  'ADMIN',
];

const createUserSchema = z.object({
  officerCode: z
    .string()
    .regex(
      /^[A-Za-z0-9-]{4,24}$/,
      'รหัสเจ้าหน้าที่ต้องเป็นตัวอักษรภาษาอังกฤษ ตัวเลข หรือขีด (-) 4-24 ตัวอักษร',
    ),
  password: z.string().min(8, 'รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร'),
  rank: z.string().min(1, 'กรุณาระบุยศ'),
  fullName: z.string().min(2, 'กรุณาระบุชื่อ-นามสกุล'),
  role: z.enum(['OFFICER', 'SUPERVISOR', 'COMMANDER', 'FINANCE', 'ADMIN']),
  stationId: z.string().min(1, 'กรุณาเลือกสถานีตำรวจ'),
  isActive: z.boolean(),
});

const updateUserSchema = z.object({
  rank: z.string().min(1, 'กรุณาระบุยศ'),
  fullName: z.string().min(2, 'กรุณาระบุชื่อ-นามสกุล'),
  role: z.enum(['OFFICER', 'SUPERVISOR', 'COMMANDER', 'FINANCE', 'ADMIN']),
  stationId: z.string().min(1, 'กรุณาเลือกสถานีตำรวจ'),
  isActive: z.boolean(),
  password: z
    .string()
    .optional()
    .refine(
      (val) => !val || val.length >= 8,
      'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 8 ตัวอักษร',
    ),
});

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = hasPermission(currentUser?.role, 'USER_MANAGE');
  const canViewUsers = hasPermission(currentUser?.role, 'USER_VIEW');

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 300);
  const [stationFilter, setStationFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState<'' | UserRole>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Form modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<OfficerDirectoryItem | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    officerCode: '',
    password: '',
    rank: 'ร.ต.อ.',
    fullName: '',
    role: 'OFFICER' as UserRole,
    stationId: '',
    isActive: true,
  });

  // Delete modal & page feedback
  const [deleteTarget, setDeleteTarget] = useState<OfficerDirectoryItem | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [pageFeedback, setPageFeedback] = useState<string | null>(null);

  const queryParams = new URLSearchParams();
  if (debouncedSearch) queryParams.set('search', debouncedSearch);
  if (isAdmin && stationFilter) queryParams.set('stationId', stationFilter);
  if (roleFilter) queryParams.set('role', roleFilter);

  const { data: users, isLoading, error } = useQuery({
    queryKey: ['users-directory', debouncedSearch, stationFilter, roleFilter],
    queryFn: () => {
      const qs = queryParams.toString();
      return apiFetch<OfficerDirectoryItem[]>(qs ? `/users?${qs}` : '/users');
    },
    enabled: canViewUsers,
  });

  const { data: stations } = useQuery({
    queryKey: ['police-stations'],
    queryFn: () => apiFetch<PoliceStation[]>('/users/stations'),
    enabled: canViewUsers,
  });

  const createMutation = useMutation({
    mutationFn: (payload: z.infer<typeof createUserSchema>) =>
      apiFetch<OfficerDirectoryItem>('/users', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['users-directory'] });
      setFormOpen(false);
      setFormError(null);
      setPageFeedback(`เพิ่มบัญชีเจ้าหน้าที่ ${created.officerCode} เรียบร้อยแล้ว`);
      showToast({
        type: 'success',
        title: `เพิ่มบัญชีเจ้าหน้าที่ ${created.officerCode} เรียบร้อยแล้ว`,
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof Error ? err.message : 'ไม่สามารถเพิ่มบัญชีเจ้าหน้าที่ได้',
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Record<string, unknown>;
    }) =>
      apiFetch<OfficerDirectoryItem>(`/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['users-directory'] });
      setFormOpen(false);
      setEditingUser(null);
      setFormError(null);
      setPageFeedback(`อัปเดตข้อมูลเจ้าหน้าที่ ${updated.officerCode} เรียบร้อยแล้ว`);
      showToast({
        type: 'success',
        title: `อัปเดตข้อมูลเจ้าหน้าที่ ${updated.officerCode} เรียบร้อยแล้ว`,
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof Error ? err.message : 'ไม่สามารถแก้ไขข้อมูลเจ้าหน้าที่ได้',
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ deleted: boolean; id: string }>(`/users/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-directory'] });
      setPageFeedback(
        `ลบบัญชีเจ้าหน้าที่ ${deleteTarget?.officerCode ?? ''} เรียบร้อยแล้ว`,
      );
      showToast({
        type: 'success',
        title: `ลบบัญชีเจ้าหน้าที่ ${deleteTarget?.officerCode ?? ''} เรียบร้อยแล้ว`,
      });
      setDeleteTarget(null);
      setDeleteError(null);
    },
    onError: (err) => {
      setDeleteError(
        err instanceof Error ? err.message : 'ไม่สามารถลบบัญชีเจ้าหน้าที่ได้',
      );
    },
  });

  const openCreateModal = () => {
    setEditingUser(null);
    setFormError(null);
    setForm({
      officerCode: '',
      password: '',
      rank: 'ร.ต.อ.',
      fullName: '',
      role: 'OFFICER',
      stationId: stations?.[0]?.id || currentUser?.stationId || '',
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEditModal = (target: OfficerDirectoryItem) => {
    setEditingUser(target);
    setFormError(null);
    setForm({
      officerCode: target.officerCode,
      password: '',
      rank: target.rank,
      fullName: target.fullName,
      role: target.role,
      stationId: target.station.id,
      isActive: target.isActive,
    });
    setFormOpen(true);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (editingUser) {
      const parsed = updateUserSchema.safeParse({
        rank: form.rank,
        fullName: form.fullName,
        role: form.role,
        stationId: form.stationId,
        isActive: form.isActive,
        password: form.password.trim() || undefined,
      });
      if (!parsed.success) {
        setFormError(parsed.error.errors[0]?.message || 'ข้อมูลไม่ถูกต้อง');
        return;
      }
      const payload: Record<string, unknown> = {
        rank: parsed.data.rank,
        fullName: parsed.data.fullName,
        role: parsed.data.role,
        stationId: parsed.data.stationId,
        isActive: parsed.data.isActive,
      };
      if (parsed.data.password) {
        payload.password = parsed.data.password;
      }
      updateMutation.mutate({ id: editingUser.id, payload });
      return;
    }

    const parsed = createUserSchema.safeParse({
      ...form,
      officerCode: form.officerCode.trim().toUpperCase(),
    });
    if (!parsed.success) {
      setFormError(parsed.error.errors[0]?.message || 'ข้อมูลไม่ถูกต้อง');
      return;
    }
    createMutation.mutate(parsed.data);
  };

  const handleQuickToggleActive = (target: OfficerDirectoryItem) => {
    setPageFeedback(null);
    updateMutation.mutate({
      id: target.id,
      payload: { isActive: !target.isActive },
    });
  };

  if (!canViewUsers || error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        เฉพาะหัวหน้างานจราจร ผู้กำกับการสถานี หรือผู้ดูแลระบบส่วนกลางเท่านั้นที่สามารถเข้าถึงเมนูนี้ได้
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="h-11 w-1.5 shrink-0 bg-police-900" />
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold text-black">
              <ShieldCheck className="h-5 w-5 text-police-900" />
              ทะเบียนเจ้าหน้าที่และสิทธิ์การใช้งาน (RBAC)
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {isAdmin
                ? 'ผู้ดูแลระบบส่วนกลางสามารถเพิ่ม แก้ไข ระงับสิทธิ์ และลบบัญชีผู้ใช้งานภายในทุกสถานีตำรวจ'
                : 'รายชื่อผู้มีสิทธิ์เข้าถึงระบบภายในสถานีตำรวจของท่าน (Station-level Data Isolation)'}
            </p>
          </div>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-police-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-police-800"
          >
            <UserPlus className="h-4 w-4" />
            เพิ่มเจ้าหน้าที่ใหม่
          </button>
        ) : (
          <span className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
            โหมดอ่านอย่างเดียว (จัดการสิทธิ์ได้เฉพาะผู้ดูแลระบบส่วนกลาง)
          </span>
        )}
      </div>

      {pageFeedback && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <span>{pageFeedback}</span>
          <button
            type="button"
            onClick={() => setPageFeedback(null)}
            className="text-emerald-700 hover:underline"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ค้นหารหัสเจ้าหน้าที่, ยศ, ชื่อ-นามสกุล..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-4 pl-10 text-sm focus:border-police-700 focus:outline-none"
            />
          </div>

          {isAdmin && (
            <select
              value={stationFilter}
              onChange={(e) => {
                setStationFilter(e.target.value);
                setPage(1);
              }}
              aria-label="กรองตามสถานีตำรวจ"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="">สถานีตำรวจ: ทั้งหมด</option>
              {stations?.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.province})
                </option>
              ))}
            </select>
          )}

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as '' | UserRole);
              setPage(1);
            }}
            aria-label="กรองตามบทบาท"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="">บทบาท: ทั้งหมด</option>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Directory Table List + Pagination */}
      {(() => {
        const allUsers = users ?? [];
        const totalUsers = allUsers.length;
        const totalPages = Math.max(1, Math.ceil(totalUsers / pageSize));
        const safePage = Math.min(page, totalPages);
        const visibleUsers = allUsers.slice(
          (safePage - 1) * pageSize,
          safePage * pageSize,
        );

        return (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] border-collapse text-left text-[13px]">
                <thead className="border-b border-slate-200 bg-slate-100/90 text-[11px] font-semibold tracking-wide text-slate-600">
                  <tr>
                    <th className="w-11 px-3 py-3 text-center">#</th>
                    <th className="whitespace-nowrap px-4 py-3">
                      รหัสเจ้าหน้าที่
                    </th>
                    <th className="whitespace-nowrap px-4 py-3">
                      ยศ ชื่อ-นามสกุล
                    </th>
                    <th className="whitespace-nowrap px-4 py-3">
                      บทบาท (RBAC)
                    </th>
                    <th className="whitespace-nowrap px-4 py-3">
                      สถานีตำรวจ
                    </th>
                    <th className="whitespace-nowrap px-4 py-3">สถานะ</th>
                    {isAdmin && (
                      <th className="whitespace-nowrap px-4 py-3 text-right">
                        จัดการ
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={isAdmin ? 7 : 6}
                        className="px-5 py-10 text-center text-sm text-slate-500"
                      >
                        กำลังโหลดรายชื่อเจ้าหน้าที่...
                      </td>
                    </tr>
                  ) : visibleUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isAdmin ? 7 : 6}
                        className="px-5 py-10 text-center text-sm text-slate-500"
                      >
                        ไม่พบรายชื่อเจ้าหน้าที่ที่ตรงกับเงื่อนไข
                      </td>
                    </tr>
                  ) : (
                    visibleUsers.map((u, idx) => {
                      const rowNo = (safePage - 1) * pageSize + idx + 1;
                      const isSelf = u.id === currentUser?.id;
                      const roleBadgeClass =
                        u.role === 'ADMIN'
                          ? 'border-purple-200 bg-purple-50 text-purple-800'
                          : u.role === 'COMMANDER'
                            ? 'border-rose-200 bg-rose-50 text-rose-800'
                            : u.role === 'SUPERVISOR'
                              ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                              : u.role === 'FINANCE'
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-sky-200 bg-sky-50 text-sky-800';
                      return (
                        <tr
                          key={u.id}
                          className="align-middle odd:bg-white even:bg-slate-50/40 transition hover:bg-sky-50/55"
                        >
                          <td className="px-3 py-2.5 text-center text-xs font-medium tabular-nums text-slate-400">
                            {rowNo}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5">
                            <div className="inline-flex items-center gap-2">
                              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-police-900">
                                {u.officerCode}
                              </span>
                              {isSelf && (
                                <span className="inline-flex whitespace-nowrap rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                                  บัญชีของคุณ
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-900">
                            {u.rank} {u.fullName}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5">
                            <span
                              className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${roleBadgeClass}`}
                            >
                              {ROLE_LABELS[u.role]}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5">
                            <div className="font-medium text-slate-800">
                              {u.station.name}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {u.station.province}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5">
                            <span
                              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                u.isActive
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-rose-200 bg-rose-50 text-rose-700'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                  u.isActive ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              {u.isActive ? 'เปิดใช้งาน' : 'ระงับสิทธิ์'}
                            </span>
                          </td>
                          {isAdmin && (
                            <td className="whitespace-nowrap px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(u)}
                                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-police-700 hover:text-police-900"
                                >
                                  <Pencil className="h-3.5 w-3.5 shrink-0" />
                                  แก้ไข
                                </button>
                                {!isSelf && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={updateMutation.isPending}
                                      onClick={() => handleQuickToggleActive(u)}
                                      title={
                                        u.isActive
                                          ? 'ระงับสิทธิ์การใช้งาน'
                                          : 'เปิดใช้งานบัญชีอีกครั้ง'
                                      }
                                      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium transition disabled:opacity-40 ${
                                        u.isActive
                                          ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                      }`}
                                    >
                                      {u.isActive ? (
                                        <>
                                          <Ban className="h-3.5 w-3.5 shrink-0" />
                                          ระงับ
                                        </>
                                      ) : (
                                        <>
                                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                          เปิดใช้
                                        </>
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDeleteError(null);
                                        setDeleteTarget(u);
                                      }}
                                      title="ลบบัญชีผู้ใช้"
                                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                                    >
                                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                                      ลบ
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <TablePagination
              page={safePage}
              totalPages={totalPages}
              total={totalUsers}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(1);
              }}
              itemLabel="บัญชี"
            />
          </div>
        );
      })()}

      {/* Create / Edit Officer Modal */}
      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingUser(null);
          setFormError(null);
        }}
        title={
          editingUser
            ? `แก้ไขข้อมูลเจ้าหน้าที่ (${editingUser.officerCode})`
            : 'เพิ่มบัญชีเจ้าหน้าที่ใหม่'
        }
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                รหัสเจ้าหน้าที่ *
              </label>
              <input
                type="text"
                required
                disabled={Boolean(editingUser)}
                value={form.officerCode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    officerCode: e.target.value.toUpperCase(),
                  })
                }
                placeholder="เช่น POL-1005"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                ยศ *
              </label>
              <input
                type="text"
                required
                value={form.rank}
                onChange={(e) => setForm({ ...form, rank: e.target.value })}
                placeholder="เช่น ร.ต.อ., พ.ต.ท., พ.ต.อ."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                ชื่อ-นามสกุล *
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="ชื่อ นามสกุล"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                บทบาท (RBAC) *
              </label>
              <select
                value={form.role}
                disabled={editingUser?.id === currentUser?.id}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value as UserRole })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                สถานีตำรวจต้นสังกัด *
              </label>
              <select
                value={form.stationId}
                required
                onChange={(e) =>
                  setForm({ ...form, stationId: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">-- เลือกสถานีตำรวจ --</option>
                {stations?.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.province})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                {editingUser
                  ? 'รีเซ็ตรหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)'
                  : 'รหัสผ่านเริ่มต้น (อย่างน้อย 8 ตัวอักษร) *'}
              </label>
              <input
                type="password"
                required={!editingUser}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={
                  editingUser
                    ? 'กรอกเฉพาะเมื่อต้องการตั้งรหัสผ่านใหม่'
                    : 'อย่างน้อย 8 ตัวอักษร'
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  disabled={editingUser?.id === currentUser?.id}
                  onChange={(e) =>
                    setForm({ ...form, isActive: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300"
                />
                เปิดใช้งานบัญชีนี้ (สามารถเข้าสู่ระบบได้)
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="rounded-lg bg-police-900 px-4 py-2 text-xs font-semibold text-white hover:bg-police-800 disabled:opacity-60"
            >
              {createMutation.isPending || updateMutation.isPending
                ? 'กำลังบันทึก...'
                : editingUser
                  ? 'บันทึกการแก้ไข'
                  : 'สร้างบัญชีเจ้าหน้าที่'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteTarget !== null}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        title="ยืนยันการลบบัญชีเจ้าหน้าที่"
      >
        {deleteTarget && (
          <div className="space-y-4">
            {deleteError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {deleteError}
              </div>
            )}
            <p className="text-sm text-slate-700">
              ต้องการลบบัญชี{' '}
              <strong>
                {deleteTarget.rank} {deleteTarget.fullName} (
                {deleteTarget.officerCode})
              </strong>{' '}
              สังกัด {deleteTarget.station.name} ใช่หรือไม่?
            </p>
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              หมายเหตุ: เพื่อรักษาความสมบูรณ์ของหลักฐานทางกฎหมาย หากบัญชีนี้เคยสร้างสำนวนหรือมี Audit Log ระบบจะไม่อนุญาตให้ลบถาวร กรุณาใช้ปุ่ม &ldquo;ระงับสิทธิ์&rdquo; แทน
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
              >
                {deleteMutation.isPending ? 'กำลังลบ...' : 'ยืนยันลบบัญชี'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
