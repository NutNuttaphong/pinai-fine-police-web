import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bell, Clock } from 'lucide-react';
import { apiFetch } from '../shared/api/http';
import { NotificationListResponse } from '../shared/types/domain';
import { formatThaiDateTime } from '../shared/utils/format';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiFetch<NotificationListResponse>('/notifications'),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const count = data?.unreadCount ?? 0;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="เปิดรายการแจ้งเตือน"
        className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-police-900"
      >
        <Bell className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
            <span className="text-xs font-bold text-police-900">
              แจ้งเตือนงานรอดำเนินการ ({count})
            </span>
            <span className="text-[11px] text-slate-500">อัปเดตอัตโนมัติ</span>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {!data || data.items.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500">
                ไม่มีรายการแจ้งเตือนเร่งด่วนในขณะนี้
              </div>
            ) : (
              data.items.map((item) => (
                <Link
                  key={item.id}
                  to={`/cases/${item.caseId}`}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 transition hover:bg-slate-50"
                >
                  {item.severity === 'HIGH' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  ) : (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-900">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                      {item.description}
                    </div>
                    <div className="mt-1 text-[10px] text-slate-400">
                      {formatThaiDateTime(item.createdAt)}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
