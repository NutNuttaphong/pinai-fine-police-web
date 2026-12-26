import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { apiFetchBlob } from '../../shared/api/http';

interface AuthenticatedEvidenceImageProps {
  caseId: string;
  evidenceId: string;
  alt: string;
  className?: string;
}

export function AuthenticatedEvidenceImage({
  caseId,
  evidenceId,
  alt,
  className = 'h-full w-full object-cover',
}: AuthenticatedEvidenceImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    setFailed(false);
    setObjectUrl(null);

    apiFetchBlob(`/cases/${caseId}/evidences/${evidenceId}/file`)
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [caseId, evidenceId]);

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 text-xs text-slate-400">
        <ImageOff className="mb-1 h-5 w-5" />
        โหลดรูปไม่สำเร็จ
      </div>
    );
  }

  if (!objectUrl) {
    return <div className="h-full w-full animate-pulse bg-slate-200" />;
  }

  return <img src={objectUrl} alt={alt} className={className} />;
}
