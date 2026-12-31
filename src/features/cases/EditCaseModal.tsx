import { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../shared/api/http';
import { OFFENSE_CATALOG } from '../../shared/constants/domain';
import {
  FineCaseDetail,
  OffenseCatalogItem,
  TicketType,
} from '../../shared/types/domain';
import { Modal } from '../../shared/components/Modal';
import { toDateTimeLocalValue } from '../../shared/utils/format';

interface EditCaseModalProps {
  open: boolean;
  onClose: () => void;
  fineCase: FineCaseDetail;
}

export function EditCaseModal({ open, onClose, fineCase }: EditCaseModalProps) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const { data: dynamicOffenses } = useQuery({
    queryKey: ['offense-catalog'],
    queryFn: () => apiFetch<OffenseCatalogItem[]>('/master-data/offenses'),
    enabled: open,
  });
  const offenseOptions =
    dynamicOffenses && dynamicOffenses.length > 0
      ? dynamicOffenses
      : OFFENSE_CATALOG;
  const isPostOrderOrPaid = Boolean(
    fineCase.orderIssuedAt ||
      fineCase.payments.length > 0 ||
      (fineCase.installments?.length ?? 0) > 0,
  );
  const [form, setForm] = useState({
    ptmTicketNo: fineCase.ptmTicketNo || '',
    ticketType: fineCase.ticketType,
    offenseCode: fineCase.offenseCode,
    offenseTitle: fineCase.offenseTitle,
    offenseLawSection: fineCase.offenseLawSection,
    licensePlate: fineCase.licensePlate,
    vehicleType: fineCase.vehicleType,
    incidentAt: toDateTimeLocalValue(fineCase.incidentAt),
    location: fineCase.location,
    fineAmount: fineCase.fineAmount,
    accusedFullName: fineCase.accused?.fullName || '',
    accusedAddress: fineCase.accused?.address || '',
    accusedPhone: fineCase.accused?.phone || '',
    accusedNationalId: '',
  });

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm({
      ptmTicketNo: fineCase.ptmTicketNo || '',
      ticketType: fineCase.ticketType,
      offenseCode: fineCase.offenseCode,
      offenseTitle: fineCase.offenseTitle,
      offenseLawSection: fineCase.offenseLawSection,
      licensePlate: fineCase.licensePlate,
      vehicleType: fineCase.vehicleType,
      incidentAt: toDateTimeLocalValue(fineCase.incidentAt),
      location: fineCase.location,
      fineAmount: fineCase.fineAmount,
      accusedFullName: fineCase.accused?.fullName || '',
      accusedAddress: fineCase.accused?.address || '',
      accusedPhone: fineCase.accused?.phone || '',
      accusedNationalId: '',
    });
  }, [open, fineCase]);

  const mutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch<FineCaseDetail>(`/cases/${fineCase.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['case-detail', fineCase.id], updated);
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      onClose();
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกการแก้ไขได้');
    },
  });

  const handleOffenseChange = (code: string) => {
    const found = offenseOptions.find((o) => o.code === code);
    if (!found) return;
    setForm((prev) => ({
      ...prev,
      offenseCode: found.code,
      offenseTitle: found.title,
      offenseLawSection: found.lawSection,
      fineAmount: found.defaultFine,
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedPlate = form.licensePlate.trim();
    const trimmedLocation = form.location.trim();
    const trimmedName = form.accusedFullName.trim();
    const trimmedAddress = form.accusedAddress.trim();
    if (!trimmedPlate || !trimmedLocation || !trimmedName || !trimmedAddress) {
      setError('กรุณากรอกทะเบียนรถ สถานที่เกิดเหตุ ชื่อ และที่อยู่ผู้ถูกกล่าวหาให้ครบถ้วน');
      return;
    }

    if (form.accusedNationalId && !/^\d{13}$/.test(form.accusedNationalId)) {
      setError('เลขบัตรประจำตัวประชาชนต้องเป็นตัวเลข 13 หลัก');
      return;
    }

    const payload: Record<string, unknown> = {
      ptmTicketNo: form.ptmTicketNo.trim(),
      ticketType: form.ticketType,
      licensePlate: trimmedPlate,
      vehicleType: form.vehicleType.trim() || 'รถยนต์ส่วนบุคคล',
      incidentAt: new Date(form.incidentAt).toISOString(),
      location: trimmedLocation,
      accusedFullName: trimmedName,
      accusedAddress: trimmedAddress,
      accusedPhone: form.accusedPhone.trim(),
    };

    if (!isPostOrderOrPaid) {
      payload.offenseCode = form.offenseCode;
      payload.offenseTitle = form.offenseTitle.trim();
      payload.offenseLawSection = form.offenseLawSection.trim();
      payload.fineAmount = Number(form.fineAmount);
    }

    if (form.accusedNationalId.trim()) {
      payload.accusedNationalId = form.accusedNationalId.trim();
    }

    mutation.mutate(payload);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`แก้ไขข้อมูลสำนวน (${fineCase.caseNumber})`}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        {isPostOrderOrPaid && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            สำนวนนี้ออกคำสั่งปรับ พหน.2-1 หรือมีการรับชำระแล้ว ระบบจึงล็อกช่องฐานความผิดและยอดค่าปรับไว้ (สามารถแก้ไขข้อมูลประกอบอื่น เช่น สถานที่เกิดเหตุ หรือที่อยู่ ได้ตามปกติ)
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              ประเภทใบสั่ง
            </label>
            <select
              value={form.ticketType}
              onChange={(e) =>
                setForm({ ...form, ticketType: e.target.value as TicketType })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="ON_SITE">ใบสั่งซึ่งหน้า</option>
              <option value="POSTAL_CAMERA">ใบสั่งกล้อง / ไปรษณีย์</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              เลขที่ใบสั่ง PTM
            </label>
            <input
              type="text"
              value={form.ptmTicketNo}
              onChange={(e) => setForm({ ...form, ptmTicketNo: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              ฐานความผิดมาตรฐาน
            </label>
            <select
              value={form.offenseCode}
              disabled={isPostOrderOrPaid}
              onChange={(e) => handleOffenseChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500"
            >
              {offenseOptions.map((o) => (
                <option key={o.code} value={o.code}>
                  [{o.code}] {o.title}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              บทบัญญัติกฎหมาย *
            </label>
            <input
              type="text"
              required
              disabled={isPostOrderOrPaid}
              value={form.offenseLawSection}
              onChange={(e) =>
                setForm({ ...form, offenseLawSection: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              ทะเบียนรถ *
            </label>
            <input
              type="text"
              required
              value={form.licensePlate}
              onChange={(e) => setForm({ ...form, licensePlate: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              ประเภทยานพาหนะ *
            </label>
            <input
              type="text"
              required
              value={form.vehicleType}
              onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
              placeholder="เช่น รถยนต์นั่งส่วนบุคคล, รถจักรยานยนต์"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              ค่าปรับ (บาท) *
            </label>
            <input
              type="number"
              min={100}
              max={100000}
              required
              disabled={isPostOrderOrPaid}
              value={form.fineAmount}
              onChange={(e) =>
                setForm({ ...form, fineAmount: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              วันเวลาที่เกิดเหตุ *
            </label>
            <input
              type="datetime-local"
              required
              value={form.incidentAt}
              onChange={(e) => setForm({ ...form, incidentAt: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              สถานที่เกิดเหตุ *
            </label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              ชื่อ-นามสกุลผู้ถูกกล่าวหา *
            </label>
            <input
              type="text"
              required
              value={form.accusedFullName}
              onChange={(e) =>
                setForm({ ...form, accusedFullName: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              เลขบัตรประชาชนใหม่ (เว้นว่างหากไม่เปลี่ยน)
            </label>
            <input
              type="text"
              maxLength={13}
              value={form.accusedNationalId}
              onChange={(e) =>
                setForm({
                  ...form,
                  accusedNationalId: e.target.value.replace(/\D/g, ''),
                })
              }
              placeholder={fineCase.accused?.nationalIdMasked || '13 หลัก'}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              ที่อยู่ผู้ถูกกล่าวหา *
            </label>
            <textarea
              rows={2}
              required
              value={form.accusedAddress}
              onChange={(e) =>
                setForm({ ...form, accusedAddress: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              โทรศัพท์ติดต่อ
            </label>
            <input
              type="text"
              value={form.accusedPhone}
              onChange={(e) =>
                setForm({ ...form, accusedPhone: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="rounded-lg bg-police-900 px-4 py-2 text-xs font-semibold text-white hover:bg-police-800 disabled:opacity-60"
          >
            {mutation.isPending ? 'กำลังบันทึก...' : 'บันทึกการแก้ไขสำนวน'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
