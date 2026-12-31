import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useState,
} from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  type?: ToastType;
  title: string;
  description?: string;
  action?: ToastAction;
  durationMs?: number;
}

interface ToastItem extends ToastOptions {
  id: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
  dismissToast: (id: string) => void;
}

const noopToast: ToastContextValue = {
  showToast: () => undefined,
  dismissToast: () => undefined,
};

const ToastContext = createContext<ToastContextValue>(noopToast);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (options: ToastOptions) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const item: ToastItem = {
        ...options,
        id,
        type: options.type ?? 'success',
      };
      setToasts((prev) => [...prev.slice(-3), item]);
      const duration = options.durationMs ?? (options.action ? 7000 : 4500);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        className="no-print pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2.5"
      >
        {toasts.map((t) => {
          const toneClasses =
            t.type === 'error'
              ? 'border-rose-300 bg-rose-50 text-rose-900'
              : t.type === 'info'
                ? 'border-police-900/30 bg-white text-police-950'
                : 'border-emerald-300 bg-emerald-50 text-emerald-950';
          const Icon =
            t.type === 'error'
              ? AlertCircle
              : t.type === 'info'
                ? Info
                : CheckCircle2;
          const iconColor =
            t.type === 'error'
              ? 'text-rose-600'
              : t.type === 'info'
                ? 'text-police-900'
                : 'text-emerald-600';

          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-[6px] border px-4 py-3 shadow-lg ${toneClasses}`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
              <div className="min-w-0 flex-1 text-xs">
                <div className="font-semibold">{t.title}</div>
                {t.description && (
                  <div className="mt-0.5 opacity-85">{t.description}</div>
                )}
                {t.action && (
                  <button
                    type="button"
                    onClick={() => {
                      t.action?.onClick();
                      dismissToast(t.id);
                    }}
                    className="mt-2 inline-flex items-center rounded bg-police-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-police-950"
                  >
                    {t.action.label}
                  </button>
                )}
              </div>
              <button
                type="button"
                aria-label="ปิดการแจ้งเตือน"
                onClick={() => dismissToast(t.id)}
                className="rounded p-0.5 opacity-60 transition hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
