import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Database, Pencil, Plus, Scale, Trash2 } from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import {
  OffenseCatalogItem,
  StationDirectoryItem,
} from '../../shared/types/domain';
import { Modal } from '../../shared/components/Modal';
import { formatCurrency } from '../../shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { hasPermission } from '../../shared/constants/permissions';

export function MasterDataPage() {
  const { user } = useAuth();
  const canManageMasterData = hasPermission(user?.role, 'MASTER_DATA_MANAGE');
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'stations' | 'offenses'>('stations');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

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
      setFeedback('ลบสถานีตำรวจเรียบร้อยแล้ว');
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : 'ลบไม่สำเร็จ');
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
      setFeedback('ลบฐานความผิดเรียบร้อยแล้ว');
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : 'ลบไม่สำเร็จ');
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
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-police-900">
            <Database className="h-6 w-6 text-police-700" />
            จัดการข้อมูลหลัก (สถานีตำรวจและฐานความผิด)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            กำหนดรายชื่อสถานีตำรวจต้นสังกัดและตารางฐานความผิดพร้อมอัตราค่าปรับมาตรฐานสำหรับทุกสถานี
          </p>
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
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/90 text-xs text-slate-600">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3.5 font-semibold">
                    รหัสสถานี
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 font-semibold">
                    ชื่อสถานีตำรวจ
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 font-semibold">
                    จังหวัด
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">
                    เจ้าหน้าที่
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">
                    สำนวน
                  </th>
                  <th className="whitespace-nowrap px-5 py-3.5 text-right font-semibold">
                    จัดการ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stations?.map((st) => (
                  <tr
                    key={st.id}
                    className="align-middle transition hover:bg-sky-50/35"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-police-900">
                        {st.code}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
                      {st.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {st.province}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium tabular-nums text-slate-800">
                      {st._count.users}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium tabular-nums text-slate-800">
                      {st._count.cases}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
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
                          onClick={() => {
                            if (window.confirm(`ยืนยันลบสถานี ${st.name}?`)) {
                              deleteStationMutation.mutate(st.id);
                            }
                          }}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" />
                          ลบ
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/90 text-xs text-slate-600">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3.5 font-semibold">
                    รหัส
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 font-semibold">
                    ฐานความผิด / มาตรากฎหมาย
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">
                    อัตราค่าปรับมาตรฐาน
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 font-semibold">
                    สถานะ
                  </th>
                  <th className="whitespace-nowrap px-5 py-3.5 text-right font-semibold">
                    จัดการ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {offenses?.map((off) => (
                  <tr
                    key={off.id}
                    className="align-middle transition hover:bg-sky-50/35"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-police-900">
                        {off.code}
                      </span>
                    </td>
                    <td className="min-w-[260px] px-4 py-3.5">
                      <div className="font-medium text-slate-900">
                        {off.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {off.lawSection}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                      {formatCurrency(off.defaultFine)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          off.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-500'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            off.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {off.isActive ? 'ใช้งานอยู่' : 'ปิดใช้งาน'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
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
                          onClick={() => {
                            if (
                              window.confirm(`ยืนยันลบฐานความผิด ${off.code}?`)
                            ) {
                              deleteOffenseMutation.mutate(off.id);
                            }
                          }}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" />
                          ลบ
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
    </div>
  );
}
