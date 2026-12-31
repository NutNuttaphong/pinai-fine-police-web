import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Database, Pencil, Plus, Scale, Trash2 } from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import {
  OffenseCatalogItem,
  StationDirectoryItem,
} from '../../shared/types/domain';
import { Modal } from '../../shared/components/Modal';
import { TablePagination } from '../../shared/components/TablePagination';
import { formatCurrency } from '../../shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { hasPermission } from '../../shared/constants/permissions';
import { useToast } from '../../shared/components/ToastContext';

export function MasterDataPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManageMasterData = hasPermission(user?.role, 'MASTER_DATA_MANAGE');
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'stations' | 'offenses'>('stations');
  const [stationPage, setStationPage] = useState(1);
  const [stationPageSize, setStationPageSize] = useState(10);
  const [offensePage, setOffensePage] = useState(1);
  const [offensePageSize, setOffensePageSize] = useState(10);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'station' | 'offense';
    id: string;
    label: string;
  } | null>(null);

  // Station modal state
  const [stationModalOpen, setStationModalOpen] = useState(false);
  const [editingStation, setEditingStation] =
    useState<StationDirectoryItem | null>(null);
  const [stationForm, setStationForm] = useState({
    code: '',
    name: '',
    province: '',
  });

  // Offense modal state
  const [offenseModalOpen, setOffenseModalOpen] = useState(false);
  const [editingOffense, setEditingOffense] =
    useState<OffenseCatalogItem | null>(null);
  const [offenseForm, setOffenseForm] = useState({
    code: '',
    title: '',
    lawSection: '',
    defaultFine: 1000,
    isActive: true,
  });

  const { data: stations } = useQuery({
    queryKey: ['master-data-stations'],
    queryFn: () => apiFetch<StationDirectoryItem[]>('/master-data/stations'),
    enabled: canManageMasterData,
  });

  const { data: offenses } = useQuery({
    queryKey: ['master-data-offenses-all'],
    queryFn: () =>
      apiFetch<OffenseCatalogItem[]>(
        '/master-data/offenses?includeInactive=true',
      ),
    enabled: canManageMasterData,
  });

  const saveStationMutation = useMutation({
    mutationFn: () => {
      if (editingStation) {
        return apiFetch(`/master-data/stations/${editingStation.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: stationForm.name,
            province: stationForm.province,
          }),
        });
      }
      return apiFetch('/master-data/stations', {
        method: 'POST',
        body: JSON.stringify(stationForm),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master-data-stations'] });
      queryClient.invalidateQueries({ queryKey: ['police-stations'] });
      setStationModalOpen(false);
      setEditingStation(null);
      setModalError(null);
      setErrorMsg(null);
      setFeedback('บันทึกข้อมูลสถานีตำรวจเรียบร้อยแล้ว');
      showToast({ type: 'success', title: 'บันทึกข้อมูลสถานีตำรวจเรียบร้อยแล้ว' });
    },
    onError: (err) => {
      setModalError(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ');
    },
  });

  const deleteStationMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/master-data/stations/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master-data-stations'] });
      queryClient.invalidateQueries({ queryKey: ['police-stations'] });
      setErrorMsg(null);
      setDeleteTarget(null);
      setFeedback('ลบสถานีตำรวจเรียบร้อยแล้ว');
      showToast({ type: 'success', title: 'ลบสถานีตำรวจเรียบร้อยแล้ว' });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : 'ลบไม่สำเร็จ';
      setErrorMsg(msg);
      setDeleteTarget(null);
      showToast({ type: 'error', title: 'ไม่สามารถลบสถานีตำรวจได้', description: msg });
    },
  });

  const saveOffenseMutation = useMutation({
    mutationFn: () => {
      if (editingOffense) {
        return apiFetch(`/master-data/offenses/${editingOffense.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: offenseForm.title,
            lawSection: offenseForm.lawSection,
            defaultFine: Number(offenseForm.defaultFine),
            isActive: offenseForm.isActive,
          }),
        });
      }
      return apiFetch('/master-data/offenses', {
        method: 'POST',
        body: JSON.stringify({
          ...offenseForm,
          defaultFine: Number(offenseForm.defaultFine),
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master-data-offenses-all'] });
      queryClient.invalidateQueries({ queryKey: ['offense-catalog'] });
      setOffenseModalOpen(false);
      setEditingOffense(null);
      setModalError(null);
      setErrorMsg(null);
      setFeedback('บันทึกข้อมูลฐานความผิดและอัตราค่าปรับเรียบร้อยแล้ว');
      showToast({
        type: 'success',
        title: 'บันทึกข้อมูลฐานความผิดเรียบร้อยแล้ว',
      });
    },
    onError: (err) => {
      setModalError(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ');
    },
  });

  const deleteOffenseMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/master-data/offenses/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master-data-offenses-all'] });
      queryClient.invalidateQueries({ queryKey: ['offense-catalog'] });
      setErrorMsg(null);
      setDeleteTarget(null);
      setFeedback('ลบฐานความผิดเรียบร้อยแล้ว');
      showToast({ type: 'success', title: 'ลบฐานความผิดเรียบร้อยแล้ว' });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : 'ลบไม่สำเร็จ';
      setErrorMsg(msg);
      setDeleteTarget(null);
      showToast({ type: 'error', title: 'ไม่สามารถลบฐานความผิดได้', description: msg });
    },
  });

  const handleStationSubmit = (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);
    saveStationMutation.mutate();
  };

  const handleOffenseSubmit = (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);
    saveOffenseMutation.mutate();
  };

  if (!canManageMasterData) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
        เฉพาะผู้ดูแลระบบส่วนกลาง (ADMIN) เท่านั้นที่สามารถเข้าถึงและจัดการข้อมูลหลักของระบบได้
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
              <Database className="h-5 w-5 text-police-900" />
              จัดการข้อมูลหลัก (สถานีตำรวจและฐานความผิด)
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              กำหนดรายชื่อสถานีตำรวจต้นสังกัดและตารางฐานความผิดพร้อมอัตราค่าปรับมาตรฐานสำหรับทุกสถานี
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setModalError(null);
            if (tab === 'stations') {
              setEditingStation(null);
              setStationForm({ code: '', name: '', province: '' });
              setStationModalOpen(true);
            } else {
              setEditingOffense(null);
              setOffenseForm({
                code: '',
                title: '',
                lawSection: '',
                defaultFine: 1000,
                isActive: true,
              });
              setOffenseModalOpen(true);
            }
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-police-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-police-800"
        >
          <Plus className="h-4 w-4" />
          {tab === 'stations' ? 'เพิ่มสถานีตำรวจใหม่' : 'เพิ่มฐานความผิดใหม่'}
        </button>
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('stations')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 pb-3 text-sm font-semibold ${
            tab === 'stations'
              ? 'border-police-900 text-police-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="h-4 w-4" />
          สถานีตำรวจ ({stations?.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setTab('offenses')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 pb-3 text-sm font-semibold ${
            tab === 'offenses'
              ? 'border-police-900 text-police-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Scale className="h-4 w-4" />
          ฐานความผิดและอัตราค่าปรับ ({offenses?.length ?? 0})
        </button>
      </div>

      {tab === 'stations' ? (
        (() => {
          const allStations = stations ?? [];
          const stationTotal = allStations.length;
          const stationTotalPages = Math.max(
            1,
            Math.ceil(stationTotal / stationPageSize),
          );
          const safeStationPage = Math.min(stationPage, stationTotalPages);
          const visibleStations = allStations.slice(
            (safeStationPage - 1) * stationPageSize,
            safeStationPage * stationPageSize,
          );

          return (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
                  <thead className="border-b border-slate-200 bg-slate-100/90 text-[11px] font-semibold tracking-wide text-slate-600">
                    <tr>
                      <th className="w-11 px-3 py-3 text-center">#</th>
                      <th className="whitespace-nowrap px-4 py-3">รหัสสถานี</th>
                      <th className="whitespace-nowrap px-4 py-3">
                        ชื่อสถานีตำรวจ
                      </th>
                      <th className="whitespace-nowrap px-4 py-3">จังหวัด</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">
                        เจ้าหน้าที่
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">
                        สำนวน
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">
                        จัดการ
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleStations.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-10 text-center text-sm text-slate-500"
                        >
                          ยังไม่มีข้อมูลสถานีตำรวจในระบบ
                        </td>
                      </tr>
                    ) : (
                      visibleStations.map((st, idx) => {
                        const rowNo =
                          (safeStationPage - 1) * stationPageSize + idx + 1;
                        return (
                          <tr
                            key={st.id}
                            className="align-middle odd:bg-white even:bg-slate-50/40 transition hover:bg-sky-50/55"
                          >
                            <td className="px-3 py-2.5 text-center text-xs font-medium tabular-nums text-slate-400">
                              {rowNo}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5">
                              <span className="inline-flex rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-police-900">
                                {st.code}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-900">
                              {st.name}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">
                              {st.province}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-right font-medium tabular-nums text-slate-800">
                              {st._count.users}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-right font-medium tabular-nums text-slate-800">
                              {st._count.cases}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setErrorMsg(null);
                                    setModalError(null);
                                    setEditingStation(st);
                                    setStationForm({
                                      code: st.code,
                                      name: st.name,
                                      province: st.province,
                                    });
                                    setStationModalOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-police-700 hover:text-police-900"
                                >
                                  <Pencil className="h-3.5 w-3.5 shrink-0" />
                                  แก้ไข
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      kind: 'station',
                                      id: st.id,
                                      label: `${st.code} — ${st.name}`,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                                >
                                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                                  ลบ
                                </button>
                              </div>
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
            </div>
          );
        })()
      ) : (
        (() => {
          const allOffenses = offenses ?? [];
          const offenseTotal = allOffenses.length;
          const offenseTotalPages = Math.max(
            1,
            Math.ceil(offenseTotal / offensePageSize),
          );
          const safeOffensePage = Math.min(offensePage, offenseTotalPages);
          const visibleOffenses = allOffenses.slice(
            (safeOffensePage - 1) * offensePageSize,
            safeOffensePage * offensePageSize,
          );

          return (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
                  <thead className="border-b border-slate-200 bg-slate-100/90 text-[11px] font-semibold tracking-wide text-slate-600">
                    <tr>
                      <th className="w-11 px-3 py-3 text-center">#</th>
                      <th className="whitespace-nowrap px-4 py-3">รหัส</th>
                      <th className="whitespace-nowrap px-4 py-3">
                        ฐานความผิด / มาตรากฎหมาย
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">
                        อัตราค่าปรับมาตรฐาน
                      </th>
                      <th className="whitespace-nowrap px-4 py-3">สถานะ</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">
                        จัดการ
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleOffenses.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-sm text-slate-500"
                        >
                          ยังไม่มีข้อมูลฐานความผิดในระบบ
                        </td>
                      </tr>
                    ) : (
                      visibleOffenses.map((off, idx) => {
                        const rowNo =
                          (safeOffensePage - 1) * offensePageSize + idx + 1;
                        return (
                          <tr
                            key={off.id}
                            className="align-middle odd:bg-white even:bg-slate-50/40 transition hover:bg-sky-50/55"
                          >
                            <td className="px-3 py-2.5 text-center text-xs font-medium tabular-nums text-slate-400">
                              {rowNo}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5">
                              <span className="inline-flex rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-police-900">
                                {off.code}
                              </span>
                            </td>
                            <td className="min-w-[260px] px-4 py-2.5">
                              <div className="font-medium text-slate-900">
                                {off.title}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-500">
                                {off.lawSection}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                              {formatCurrency(off.defaultFine)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5">
                              <span
                                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                  off.isActive
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-slate-200 bg-slate-100 text-slate-500'
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                    off.isActive
                                      ? 'bg-emerald-500'
                                      : 'bg-slate-400'
                                  }`}
                                />
                                {off.isActive ? 'ใช้งานอยู่' : 'ปิดใช้งาน'}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setErrorMsg(null);
                                    setModalError(null);
                                    setEditingOffense(off);
                                    setOffenseForm({
                                      code: off.code,
                                      title: off.title,
                                      lawSection: off.lawSection,
                                      defaultFine: off.defaultFine,
                                      isActive: off.isActive,
                                    });
                                    setOffenseModalOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-police-700 hover:text-police-900"
                                >
                                  <Pencil className="h-3.5 w-3.5 shrink-0" />
                                  แก้ไข
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      kind: 'offense',
                                      id: off.id,
                                      label: `${off.code} — ${off.title}`,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                                >
                                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                                  ลบ
                                </button>
                              </div>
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
            </div>
          );
        })()
      )}

      {/* Station Modal */}
      <Modal
        open={stationModalOpen}
        onClose={() => {
          setModalError(null);
          setStationModalOpen(false);
        }}
        title={editingStation ? 'แก้ไขสถานีตำรวจ' : 'เพิ่มสถานีตำรวจใหม่'}
      >
        <form onSubmit={handleStationSubmit} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {modalError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700">
              รหัสสถานี *
            </label>
            <input
              type="text"
              required
              disabled={Boolean(editingStation)}
              value={stationForm.code}
              onChange={(e) =>
                setStationForm({
                  ...stationForm,
                  code: e.target.value.toUpperCase(),
                })
              }
              placeholder="เช่น STN-10201"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              ชื่อสถานีตำรวจ *
            </label>
            <input
              type="text"
              required
              value={stationForm.name}
              onChange={(e) =>
                setStationForm({ ...stationForm, name: e.target.value })
              }
              placeholder="เช่น สน.บางรัก"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              จังหวัด *
            </label>
            <input
              type="text"
              required
              value={stationForm.province}
              onChange={(e) =>
                setStationForm({ ...stationForm, province: e.target.value })
              }
              placeholder="เช่น กรุงเทพมหานคร"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setStationModalOpen(false);
              }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saveStationMutation.isPending}
              className="rounded-lg bg-police-900 px-4 py-2 text-xs font-semibold text-white"
            >
              บันทึก
            </button>
          </div>
        </form>
      </Modal>

      {/* Offense Modal */}
      <Modal
        open={offenseModalOpen}
        onClose={() => {
          setModalError(null);
          setOffenseModalOpen(false);
        }}
        title={editingOffense ? 'แก้ไขฐานความผิด' : 'เพิ่มฐานความผิดและอัตราค่าปรับ'}
      >
        <form onSubmit={handleOffenseSubmit} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {modalError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                รหัสฐานความผิด *
              </label>
              <input
                type="text"
                required
                disabled={Boolean(editingOffense)}
                value={offenseForm.code}
                onChange={(e) =>
                  setOffenseForm({
                    ...offenseForm,
                    code: e.target.value.toUpperCase(),
                  })
                }
                placeholder="เช่น TR-501"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                อัตราค่าปรับมาตรฐาน (บาท) *
              </label>
              <input
                type="number"
                min={100}
                max={100000}
                required
                value={offenseForm.defaultFine}
                onChange={(e) =>
                  setOffenseForm({
                    ...offenseForm,
                    defaultFine: Number(e.target.value),
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              ชื่อฐานความผิด *
            </label>
            <input
              type="text"
              required
              value={offenseForm.title}
              onChange={(e) =>
                setOffenseForm({ ...offenseForm, title: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              บทบัญญัติ / มาตรากฎหมาย *
            </label>
            <input
              type="text"
              required
              value={offenseForm.lawSection}
              onChange={(e) =>
                setOffenseForm({ ...offenseForm, lawSection: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={offenseForm.isActive}
              onChange={(e) =>
                setOffenseForm({ ...offenseForm, isActive: e.target.checked })
              }
            />
            เปิดใช้งานในรายการเลือกสร้างสำนวน
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setOffenseModalOpen(false);
              }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saveOffenseMutation.isPending}
              className="rounded-lg bg-police-900 px-4 py-2 text-xs font-semibold text-white"
            >
              บันทึก
            </button>
          </div>
        </form>
      </Modal>

      {/* Styled Delete Confirmation Modal (replaces browser window.confirm) */}
      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title={
          deleteTarget?.kind === 'station'
            ? 'ยืนยันการลบสถานีตำรวจ'
            : 'ยืนยันการลบฐานความผิด'
        }
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              ต้องการลบข้อมูล <strong>{deleteTarget.label}</strong> ใช่หรือไม่?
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
                disabled={
                  deleteStationMutation.isPending ||
                  deleteOffenseMutation.isPending
                }
                onClick={() => {
                  if (deleteTarget.kind === 'station') {
                    deleteStationMutation.mutate(deleteTarget.id);
                  } else {
                    deleteOffenseMutation.mutate(deleteTarget.id);
                  }
                }}
                className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
              >
                ยืนยันการลบ
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
