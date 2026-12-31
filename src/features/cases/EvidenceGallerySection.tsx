import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, Expand, Trash2, Upload } from 'lucide-react';
import { apiFetch } from '../../shared/api/http';
import { CaseEvidence, FineCaseDetail } from '../../shared/types/domain';
import { Modal } from '../../shared/components/Modal';
import { AuthenticatedEvidenceImage } from './AuthenticatedEvidenceImage';
import {
  formatThaiDateTime,
  toDateTimeLocalValue,
} from '../../shared/utils/format';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface EvidenceGallerySectionProps {
  fineCase: FineCaseDetail;
  canUpload: boolean;
  canDelete: boolean;
}

export function EvidenceGallerySection({
  fineCase,
  canUpload,
  canDelete,
}: EvidenceGallerySectionProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [caption, setCaption] = useState('');
  const [capturedAt, setCapturedAt] = useState(() =>
    toDateTimeLocalValue(fineCase.incidentAt),
  );
  const [localError, setLocalError] = useState<string | null>(null);
  const [lightboxItem, setLightboxItem] = useState<CaseEvidence | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CaseEvidence | null>(null);

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      selectedFiles.forEach((f) => formData.append('files', f));
      if (caption.trim()) {
        formData.append('caption', caption.trim());
      }
      if (capturedAt) {
        formData.append('capturedAt', new Date(capturedAt).toISOString());
      }
      return apiFetch<FineCaseDetail>(`/cases/${fineCase.id}/evidences`, {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['case-detail', fineCase.id], updated);
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      setSelectedFiles([]);
      setCaption('');
      setLocalError(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    onError: (err) => {
      setLocalError(
        err instanceof Error ? err.message : 'ไม่สามารถอัปโหลดรูปภาพได้',
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (evidenceId: string) =>
      apiFetch<FineCaseDetail>(
        `/cases/${fineCase.id}/evidences/${evidenceId}`,
        { method: 'DELETE' },
      ),
    onSuccess: (updated) => {
      queryClient.setQueryData(['case-detail', fineCase.id], updated);
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      setLightboxItem(null);
      setDeleteTarget(null);
    },
    onError: (err) => {
      setLocalError(err instanceof Error ? err.message : 'ไม่สามารถลบรูปภาพได้');
    },
  });

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setLocalError(null);
    const list = Array.from(e.target.files || []);
    if (list.length === 0) return;

    if (list.length > 5) {
      setLocalError('อัปโหลดได้ครั้งละไม่เกิน 5 รูป');
      return;
    }

    for (const file of list) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setLocalError('รองรับเฉพาะไฟล์ภาพ JPEG, PNG หรือ WebP เท่านั้น');
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setLocalError(`ไฟล์ ${file.name} มีขนาดเกิน 5 MB`);
        return;
      }
    }

    setSelectedFiles(list);
  };

  const handleUploadSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      setLocalError('กรุณาเลือกรูปภาพอย่างน้อย 1 รูป');
      return;
    }
    uploadMutation.mutate();
  };

  const formatKb = (bytes: number) =>
    bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  return (
    <div className="space-y-5">
      {canUpload && (
        <form
          onSubmit={handleUploadSubmit}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-police-900">
            <Camera className="h-4 w-4 text-police-700" />
            อัปโหลดรูปภาพประกอบความผิดเพิ่มเติม (สูงสุด 10 รูปต่อสำนวน)
          </div>

          {localError && (
            <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {localError}
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                เลือกไฟล์รูปภาพ (JPEG, PNG, WebP ไม่เกิน 5 MB/รูป)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileChange}
                className="mt-1 block w-full cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-police-900 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-police-800"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                วันและเวลาที่จับภาพได้
              </label>
              <input
                type="datetime-local"
                value={capturedAt}
                onChange={(e) => setCapturedAt(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                คำอธิบายภาพ (ถ้ามี)
              </label>
              <input
                type="text"
                maxLength={300}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="เช่น ภาพขณะฝ่าฝืนสัญญาณไฟ"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {selectedFiles.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sky-50 px-3 py-2 text-xs text-police-900">
              <span>
                เลือกแล้ว {selectedFiles.length} รูป:{' '}
                {selectedFiles.map((f) => f.name).join(', ')}
              </span>
              <button
                type="submit"
                disabled={uploadMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-police-900 px-4 py-1.5 font-semibold text-white hover:bg-police-800 disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploadMutation.isPending ? 'กำลังอัปโหลด...' : 'อัปโหลดรูปภาพ'}
              </button>
            </div>
          )}
        </form>
      )}

      {/* Evidence Photo Grid */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-police-900">
            คลังรูปภาพหลักฐานประกอบความผิด ({fineCase.evidences.length} รูป)
          </h3>
          <span className="text-xs text-slate-500">
            เข้าถึงได้เฉพาะเจ้าหน้าที่ในสถานีที่มีสิทธิ์เท่านั้น
          </span>
        </div>

        {fineCase.evidences.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-10 text-center text-sm text-slate-500">
            ยังไม่มีรูปภาพประกอบความผิดในสำนวนนี้
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fineCase.evidences.map((ev) => (
              <div
                key={ev.id}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => setLightboxItem(ev)}
                  className="relative block aspect-video w-full overflow-hidden bg-slate-100"
                >
                  <AuthenticatedEvidenceImage
                    caseId={fineCase.id}
                    evidenceId={ev.id}
                    alt={ev.caption || ev.originalName}
                  />
                  <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-slate-900/70 px-2 py-1 text-[11px] font-medium text-white opacity-90 transition group-hover:opacity-100">
                    <Expand className="h-3 w-3" />
                    ขยายดูภาพ
                  </span>
                </button>

                <div className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="truncate text-xs font-semibold text-slate-900">
                      {ev.caption || 'ภาพถ่ายประกอบความผิด'}
                    </div>
                    {ev.source === 'CITIZEN_EXPLANATION' && (
                      <span className="shrink-0 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-800">
                        แนบโดยประชาชน
                      </span>
                    )}
                  </div>
                  {ev.capturedAt && (
                    <div className="mt-0.5 text-[11px] font-medium text-police-700">
                      จับภาพเมื่อ: {formatThaiDateTime(ev.capturedAt)}
                    </div>
                  )}
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {formatKb(ev.fileSize)} • บันทึก {formatThaiDateTime(ev.uploadedAt)}
                    </span>
                    {canDelete && ev.source !== 'CITIZEN_EXPLANATION' && (
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => setDeleteTarget(ev)}
                        className="rounded p-1 text-rose-600 hover:bg-rose-50"
                        aria-label={`ลบรูป ${ev.originalName}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {ev.source === 'CITIZEN_EXPLANATION' || !ev.uploadedBy
                      ? 'โดย ประชาชนผู้ถูกกล่าวหา (Citizen Portal)'
                      : `โดย ${ev.uploadedBy.rank} ${ev.uploadedBy.fullName}`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      <Modal
        open={lightboxItem !== null}
        onClose={() => setLightboxItem(null)}
        title={lightboxItem?.caption || lightboxItem?.originalName || 'รูปภาพหลักฐาน'}
        maxWidthClass="max-w-4xl"
      >
        {lightboxItem && (
          <div className="space-y-3">
            <div className="max-h-[70vh] overflow-hidden rounded-lg bg-slate-950">
              <AuthenticatedEvidenceImage
                caseId={fineCase.id}
                evidenceId={lightboxItem.id}
                alt={lightboxItem.caption || lightboxItem.originalName}
                className="mx-auto max-h-[70vh] w-auto object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <div className="space-y-0.5">
                {lightboxItem.source === 'CITIZEN_EXPLANATION' && (
                  <div className="inline-block rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800">
                    หลักฐานแนบโดยประชาชน (ผ่าน Citizen Portal)
                  </div>
                )}
                {lightboxItem.capturedAt && (
                  <div className="font-semibold text-police-900">
                    เวลาที่จับภาพได้: {formatThaiDateTime(lightboxItem.capturedAt)}
                  </div>
                )}
                <div>
                  ขนาดไฟล์: {formatKb(lightboxItem.fileSize)}
                </div>
              </div>
              <div>
                {lightboxItem.source === 'CITIZEN_EXPLANATION' ||
                !lightboxItem.uploadedBy
                  ? 'อัปโหลดโดย ประชาชนผู้ถูกกล่าวหา (Citizen Portal)'
                  : `อัปโหลดโดย ${lightboxItem.uploadedBy.rank} ${lightboxItem.uploadedBy.fullName}`}{' '}
                เมื่อ {formatThaiDateTime(lightboxItem.uploadedAt)}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Styled Delete Confirmation Modal (replaces window.confirm) */}
      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="ยืนยันการลบรูปภาพหลักฐาน"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              ต้องการลบรูปภาพหลักฐาน{' '}
              <strong>{deleteTarget.caption || 'ภาพถ่ายประกอบความผิด'}</strong>{' '}
              ออกจากสำนวนใช่หรือไม่?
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
                {deleteMutation.isPending ? 'กำลังลบ...' : 'ยืนยันลบรูปภาพ'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
