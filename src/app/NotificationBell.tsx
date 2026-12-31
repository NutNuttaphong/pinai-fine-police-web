import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bell, CheckCheck, Clock } from 'lucide-react';
import { apiFetch } from '../shared/api/http';
import {
  NotificationItem,
  NotificationListResponse,
} from '../shared/types/domain';
import { formatThaiDateTime } from '../shared/utils/format';
import { useAuth } from '../features/auth/AuthContext';

const MAX_STORED_READ_KEYS = 200;

function getNotificationKey(item: NotificationItem): string {
  return `${item.id}:${item.createdAt}`;
}

function getStorageKey(userId: string): string {
  return `pfp_read_notifications_${userId}`;
}

function loadReadKeys(userId: string | undefined): Set<string> {
  if (!userId || typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'));
    }
    return new Set();
  } catch {
    return new Set();
  }
}

function saveReadKeys(userId: string | undefined, keys: Set<string>) {
  if (!userId || typeof window === 'undefined') return;
  try {
    const trimmed = Array.from(keys).slice(-MAX_STORED_READ_KEYS);
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [readKeys, setReadKeys] = useState<Set<string>>(() =>
    loadReadKeys(user?.id),
  );
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setReadKeys(loadReadKeys(user?.id));
  }, [user?.id]);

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

  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const readInCurrentList = useMemo(
    () => items.filter((item) => readKeys.has(getNotificationKey(item))).length,
    [items, readKeys],
  );
  const unreadCount = Math.max(0, (data?.unreadCount ?? 0) - readInCurrentList);

  const markAsRead = (item: NotificationItem) => {
    const key = getNotificationKey(item);
    setReadKeys((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      saveReadKeys(user?.id, next);
      return next;
    });
  };

  const markAllAsRead = () => {
    if (items.length === 0) return;
    setReadKeys((prev) => {
      const next = new Set(prev);
      for (const item of items) {
        next.add(getNotificationKey(item));
      }
      saveReadKeys(user?.id, next);
      return next;
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="เปิดรายการแจ้งเตือน"
        className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-police-900"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
            <span className="text-xs font-bold text-police-900">
              แจ้งเตือนงานรอดำเนินการ ({unreadCount})
            </span>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-police-700 hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                อ่านทั้งหมด
              </button>
            ) : (
              <span className="text-[11px] text-slate-500">อัปเดตอัตโนมัติ</span>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500">
                ไม่มีรายการแจ้งเตือนเร่งด่วนในขณะนี้
              </div>
            ) : (
              items.map((item) => {
                const isRead = readKeys.has(getNotificationKey(item));
                return (
                  <Link
                    key={item.id}
                    to={`/cases/${item.caseId}`}
                    onClick={() => {
                      markAsRead(item);
                      setOpen(false);
                    }}
                    className={`flex items-start gap-3 px-4 py-3 transition hover:bg-slate-50 ${
                      isRead ? 'bg-white' : 'bg-sky-50/40'
                    }`}
                  >
                    {item.severity === 'HIGH' ? (
                      <AlertTriangle
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isRead ? 'text-rose-400' : 'text-rose-600'
                        }`}
                      />
                    ) : (
                      <Clock
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isRead ? 'text-amber-400' : 'text-amber-600'
                        }`}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className={`text-xs ${
                            isRead
                              ? 'font-medium text-slate-600'
                              : 'font-semibold text-slate-900'
                          }`}
                        >
                          {item.title}
                        </div>
                        {!isRead && (
                          <span
                            aria-label="ยังไม่ได้อ่าน"
                            className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-600"
                          />
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                        {item.description}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {formatThaiDateTime(item.createdAt)}
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
