import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Save, Send, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { apiFetch } from '../../shared/api/http';
import { OFFENSE_CATALOG } from '../../shared/constants/domain';
import { hasPermission } from '../../shared/constants/permissions';
import { useToast } from '../../shared/components/ToastContext';
import { toDateTimeLocalValue } from '../../shared/utils/format';

const VEHICLE_TYPE_PRESETS = [
  'รถยนต์นั่งส่วนบุคคลไม่เกิน 7 คน',
  'รถจักรยานยนต์ส่วนบุคคล',
  'รถกระบะบรรทุกส่วนบุคคล',
  'รถบรรทุก',
  'รถตู้โดยสาร',
];

function isValidThaiNationalIdChecksum(id: string): boolean {
  if (!/^\d{13}$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(id[i]) * (13 - i);
  }
  const checkDigit = (11 - (sum % 11)) % 10;
  return checkDigit === Number(id[12]);
}
import {
  FineCaseDetail,
  OffenseCatalogItem,
  TicketType,
} from '../../shared/types/domain';
import { useAuth } from '../auth/AuthContext';

const createCaseSchema = z.object({
  ptmTicketNo: z.string().trim().optional(),
  ticketType: z.enum(['ON_SITE', 'POSTAL_CAMERA']),
  offenseCode: z.string().trim().min(1, 'กรุณาเลือกรหัสฐานความผิด'),
  offenseTitle: z.string().trim().min(1, 'กรุณาระบุฐานความผิด'),
  offenseLawSection: z.string().trim().min(1, 'กรุณาระบุมาตรากฎหมาย'),
  licensePlate: z.string().trim().min(2, 'กรุณาระบุหมายเลขทะเบียนรถ'),
  vehicleType: z.string().trim().min(1, 'กรุณาระบุประเภทยานพาหนะ'),
  incidentAt: z.string().trim().min(1, 'กรุณาระบุวันเวลาที่เกิดเหตุ'),
  location: z.string().trim().min(3, 'กรุณาระบุสถานที่เกิดเหตุ'),
  fineAmount: z.number().min(100, 'ค่าปรับขั้นต่ำ 100 บาท').max(100000),
  accusedNationalId: z
    .string()
    .trim()
    .regex(/^\d{13}$/, 'เลขบัตรประจำตัวประชาชนต้องเป็นตัวเลข 13 หลัก'),
  accusedFullName: z.string().trim().min(2, 'กรุณาระบุชื่อ-นามสกุลผู้ถูกกล่าวหา'),
  accusedAddress: z.string().trim().min(5, 'กรุณาระบุที่อยู่สำหรับจัดส่งเอกสาร'),
  accusedPhone: z.string().trim().optional(),
});

export function CreateCasePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const submitModeRef = useRef<'DRAFT' | 'ISSUE_NOTICE'>('DRAFT');

  const { data: dynamicOffenses } = useQuery({
    queryKey: ['offense-catalog'],
    queryFn: () => apiFetch<OffenseCatalogItem[]>('/master-data/offenses'),
  });

  const offenseOptions =
    dynamicOffenses && dynamicOffenses.length > 0
      ? dynamicOffenses
      : OFFENSE_CATALOG;
  const defaultOffense = offenseOptions[0];
  const [form, setForm] = useState({
    ptmTicketNo: '',
    ticketType: 'ON_SITE' as TicketType,
    offenseCode: defaultOffense.code,
    offenseTitle: defaultOffense.title,
    offenseLawSection: defaultOffense.lawSection,
    licensePlate: '',
    vehicleType: 'รถยนต์นั่งส่วนบุคคลไม่เกิน 7 คน',
    incidentAt: toDateTimeLocalValue(),
    location: '',
    fineAmount: defaultOffense.defaultFine,
    accusedNationalId: '',
    accusedFullName: '',
    accusedAddress: '',
    accusedPhone: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [evidenceFiles, setEvidenceFiles] = useState<
    Array<{ file: File; previewUrl: string }>
  >([]);
  const [evidenceCaption, setEvidenceCaption] = useState('');
  const [evidenceCapturedAt, setEvidenceCapturedAt] = useState(() =>
    toDateTimeLocalValue(),
  );
  const evidenceFilesRef = useRef(evidenceFiles);
  evidenceFilesRef.current = evidenceFiles;

  useEffect(() => {
    return () => {
      evidenceFilesRef.current.forEach((item) =>
        URL.revokeObjectURL(item.previewUrl),
      );
    };
  }, []);

  const handleEvidenceSelect = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const chosen = Array.from(e.target.files || []);
    if (chosen.length === 0) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    const remainingSlots = 5 - evidenceFiles.length;
    if (chosen.length > remainingSlots) {
      setError('แนบรูปภาพประกอบความผิดได้สูงสุด 5 รูปในขั้นตอนสร้างสำนวน');
      return;
    }

    for (const file of chosen) {
      if (!allowed.includes(file.type)) {
        setError('รองรับเฉพาะไฟล์รูปภาพ JPEG, PNG หรือ WebP เท่านั้น');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError(`ไฟล์ ${file.name} มีขนาดเกิน 5 MB`);
        return;
      }
    }

    const nextItems = chosen.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setEvidenceFiles((prev) => [...prev, ...nextItems]);
    e.target.value = '';
  };

  const removeEvidenceAt = (idx: number) => {
    setEvidenceFiles((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const mutation = useMutation({
    mutationFn: async ({
      payload,
      issueNoticeImmediately,
    }: {
      payload: z.infer<typeof createCaseSchema>;
      issueNoticeImmediately: boolean;
    }): Promise<{ fineCase: FineCaseDetail; partialWarning?: string }> => {
      const created = await apiFetch<FineCaseDetail>('/cases', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          incidentAt: new Date(payload.incidentAt).toISOString(),
        }),
      });

      const warnings: string[] = [];
      let latest = created;

      if (evidenceFiles.length > 0) {
        try {
          const formData = new FormData();
          evidenceFiles.forEach((item) => formData.append('files', item.file));
          if (evidenceCaption.trim()) {
            formData.append('caption', evidenceCaption.trim());
          }
          if (evidenceCapturedAt) {
            formData.append(
              'capturedAt',
              new Date(evidenceCapturedAt).toISOString(),
            );
          }
          latest = await apiFetch<FineCaseDetail>(
            `/cases/${created.id}/evidences`,
            {
              method: 'POST',
              body: formData,
            },
          );
        } catch (err) {
          warnings.push(
            `อัปโหลดรูปภาพไม่สำเร็จ (${err instanceof Error ? err.message : 'กรุณาแนบเพิ่มเติมในหน้าสำนวน'})`,
          );
        }
      }

      if (issueNoticeImmediately) {
        try {
          latest = await apiFetch<FineCaseDetail>(
            `/cases/${created.id}/issue-notice`,
            {
              method: 'POST',
              body: JSON.stringify({ explanationDays: 30 }),
            },
          );
        } catch (err) {
          warnings.push( 
            `ยังไม่ได้ออก พหน.1 (${err instanceof Error ? err.message : 'กรุณากดออก พหน.1 ในหน้าสำนวน'})`,
          );
        }
      }

      return {
        fineCase: latest,
        partialWarning: warnings.length > 0 ? warnings.join(' • ') : undefined,
      };
    },
    onSuccess: ({ fineCase: created, partialWarning }, vars) => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (partialWarning) {
        showToast({
          type: 'info',
          title: `สร้างร่างสำนวน ${created.caseNumber} แล้ว แต่มีขั้นตอนที่ยังไม่สมบูรณ์`,
          description: partialWarning,
          durationMs: 7000,
        });
      } else {
        showToast({
          type: 'success',
          title: vars.issueNoticeImmediately
            ? `สร้างสำนวน ${created.caseNumber} และออก พหน.1 เรียบร้อยแล้ว`
            : `บันทึกร่างสำนวน ${created.caseNumber} เรียบร้อยแล้ว`,
        });
      }
      navigate(`/cases/${created.id}`);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'ไม่สามารถสร้างสำนวนได้');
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
    const parsed = createCaseSchema.safeParse({
      ...form,
      fineAmount: Number(form.fineAmount),
    });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || 'ข้อมูลไม่ถูกต้อง');
      return;
    }
    mutation.mutate({
      payload: parsed.data,
      issueNoticeImmediately: submitModeRef.current === 'ISSUE_NOTICE',
    });
  };

  if (!hasPermission(user?.role, 'CASE_CREATE')) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <h2 className="font-semibold">ไม่มีสิทธิ์สร้างสำนวนพินัยใหม่</h2>
        <p className="mt-1 text-xs">
          การสร้างสำนวนพินัยจราจรเป็นหน้าที่เฉพาะบทบาท <strong>พนักงานเจ้าหน้าที่ (OFFICER)</strong> เท่านั้น
        </p>
        <Link
          to="/cases"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-police-900 px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          กลับไปทะเบียนสำนวน
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link
          to="/cases"
          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-police-900">
            สร้างสำนวนพินัยจราจรใหม่
          </h1>
          <p className="text-xs text-slate-500">
            บันทึกข้อมูลความผิดและผู้ถูกกล่าวหาเพื่อออกหนังสือแจ้งข้อกล่าวหา (พหน.1)
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Ticket & Offense */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="border-b border-slate-100 pb-3 text-sm font-semibold text-police-900">
            1. ข้อมูลใบสั่งและฐานความผิดทางพินัย
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                <option value="ON_SITE">ใบสั่งซึ่งหน้า (พบตัวผู้ขับขี่)</option>
                <option value="POSTAL_CAMERA">ใบสั่งกล้อง / ส่งไปรษณีย์</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                เลขที่ใบสั่ง PTM (ถ้ามี)
              </label>
              <input
                type="text"
                value={form.ptmTicketNo}
                onChange={(e) =>
                  setForm({ ...form, ptmTicketNo: e.target.value })
                }
                placeholder="เช่น PTM-6900199999"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                เลือกฐานความผิดมาตรฐาน
              </label>
              <select
                value={form.offenseCode}
                onChange={(e) => handleOffenseChange(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {offenseOptions.map((o) => (
                  <option key={o.code} value={o.code}>
                    [{o.code}] {o.title} (อัตราแนะนำ {o.defaultFine} บาท)
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                บทบัญญัติกฎหมายที่เกี่ยวข้อง
              </label>
              <input
                type="text"
                required
                value={form.offenseLawSection}
                onChange={(e) =>
                  setForm({ ...form, offenseLawSection: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                หมายเลขทะเบียนรถ *
              </label>
              <input
                type="text"
                required
                value={form.licensePlate}
                onChange={(e) =>
                  setForm({ ...form, licensePlate: e.target.value })
                }
                placeholder="เช่น กข 4829 กรุงเทพมหานคร"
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
                onChange={(e) =>
                  setForm({ ...form, vehicleType: e.target.value })
                }
                placeholder="เช่น รถยนต์นั่งส่วนบุคคล, รถจักรยานยนต์, รถกระบะ"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {VEHICLE_TYPE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setForm({ ...form, vehicleType: preset })}
                    className={`rounded border px-2 py-0.5 text-[11px] transition ${
                      form.vehicleType === preset
                        ? 'border-police-900 bg-police-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-police-900'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                อัตราค่าปรับเบื้องต้น (บาท) *
              </label>
              <input
                type="number"
                min={100}
                max={100000}
                required
                value={form.fineAmount}
                onChange={(e) =>
                  setForm({ ...form, fineAmount: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                วันและเวลาที่เกิดเหตุ *
              </label>
              <input
                type="datetime-local"
                required
                value={form.incidentAt}
                onChange={(e) =>
                  setForm({ ...form, incidentAt: e.target.value })
                }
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
                placeholder="ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Accused Person */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="border-b border-slate-100 pb-3 text-sm font-semibold text-police-900">
            2. ข้อมูลผู้ถูกกล่าวหา (เข้ารหัสและปกปิดข้อมูลตาม PDPA)
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                เลขประจำตัวประชาชน 13 หลัก *
              </label>
              <input
                type="text"
                required
                maxLength={13}
                value={form.accusedNationalId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    accusedNationalId: e.target.value.replace(/\D/g, ''),
                  })
                }
                placeholder="ตัวเลข 13 หลัก ไม่ต้องใส่ขีด"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
              {form.accusedNationalId.length === 13 && (
                <div
                  className={`mt-1 text-[11px] ${
                    isValidThaiNationalIdChecksum(form.accusedNationalId)
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {isValidThaiNationalIdChecksum(form.accusedNationalId)
                    ? '✓ เลขประจำตัวประชาชนผ่านการตรวจสอบ Checksum 13 หลัก'
                    : 'หมายเหตุ: เลขหลักตรวจสอบ (Mod-11) ไม่ตรงรูปแบบบัตร ปชช. ไทย (ยังบันทึกได้หากเป็นข้อมูลทดสอบ)'}
                </div>
              )}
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
                placeholder="คำนำหน้า ชื่อ นามสกุล"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                ที่อยู่ตามทะเบียนบ้าน / ที่อยู่จัดส่งหนังสือ *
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
                หมายเลขโทรศัพท์ติดต่อ
              </label>
              <input
                type="text"
                value={form.accusedPhone}
                onChange={(e) =>
                  setForm({ ...form, accusedPhone: e.target.value })
                }
                placeholder="08x-xxx-xxxx"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Section 3: Offense Evidence Photos */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-semibold text-police-900">
            <Camera className="h-4 w-4 text-police-700" />
            3. รูปภาพประกอบความผิด (หลักฐานภาพถ่าย — ถ้ามี)
          </h2>
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  เลือกรูปภาพ (JPEG, PNG, WebP ไม่เกิน 5 MB/รูป สูงสุด 5 รูป)
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleEvidenceSelect}
                  className="mt-1 block w-full cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-police-900 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-police-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  วันและเวลาที่จับภาพได้
                </label>
                <input
                  type="datetime-local"
                  value={evidenceCapturedAt}
                  onChange={(e) => setEvidenceCapturedAt(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  คำอธิบายรูปภาพประกอบความผิด
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={evidenceCaption}
                  onChange={(e) => setEvidenceCaption(e.target.value)}
                  placeholder="เช่น ภาพจากกล้องตรวจจับความเร็ว"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {evidenceFiles.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {evidenceFiles.map((item, idx) => (
                  <div
                    key={item.previewUrl}
                    className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                  >
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="aspect-square w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeEvidenceAt(idx)}
                      aria-label={`ลบรูป ${item.file.name}`}
                      className="absolute top-1.5 right-1.5 rounded-md bg-rose-600/90 p-1 text-white shadow-xs hover:bg-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <div className="truncate px-2 py-1 text-[11px] text-slate-600">
                      {item.file.name}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <div className="flex flex-wrap justify-end gap-3">
          <Link
            to="/cases"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ยกเลิก
          </Link>
          <button
            type="submit"
            disabled={mutation.isPending}
            onClick={() => {
              submitModeRef.current = 'DRAFT';
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-police-900 bg-white px-5 py-2.5 text-sm font-semibold text-police-900 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {mutation.isPending && submitModeRef.current === 'DRAFT'
              ? 'กำลังบันทึก...'
              : 'บันทึกร่างสำนวน'}
          </button>
          {hasPermission(user?.role, 'NOTICE_ISSUE') && (
            <button
              type="submit"
              disabled={mutation.isPending}
              onClick={() => {
                submitModeRef.current = 'ISSUE_NOTICE';
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-police-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-police-950 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {mutation.isPending && submitModeRef.current === 'ISSUE_NOTICE'
                ? 'กำลังบันทึกและออก พหน.1...'
                : 'บันทึกและออก พหน.1 ทันที'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
