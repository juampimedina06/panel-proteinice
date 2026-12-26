import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { newId } from '../../core/id.ts';

export interface Toast {
  message: string;
  tone?: 'info' | 'success' | 'error';
  link?: { to: string; label: string };
}

const TONES = {
  info: { tone: 'info', icon: Info },
  success: { tone: 'ok', icon: CircleCheck },
  error: { tone: 'danger', icon: TriangleAlert },
} as const;

const ToastContext = createContext<(toast: Toast) => void>(() => {});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<(Toast & { id: string })[]>([]);
  const dismiss = useCallback((id: string) => setToasts((list) => list.filter((toast) => toast.id !== id)), []);
  const push = useCallback(
    (toast: Toast) => {
      const id = newId();
      setToasts((list) => [...list.slice(-3), { ...toast, id }]);
      setTimeout(() => dismiss(id), toast.tone === 'error' ? 9000 : 6000);
    },
    [dismiss],
  );
  const viewport = useMemo(
    () => (
      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-20 z-50 flex flex-col items-center gap-2 lg:bottom-4 lg:left-auto lg:items-end">
        {toasts.map((toast) => {
          const { tone, icon: Icon } = TONES[toast.tone ?? 'info'];
          return (
            <div key={toast.id} data-tone={tone} className="notice enter pointer-events-auto w-full max-w-sm items-center shadow-overlay">
              <Icon aria-hidden className="size-6 shrink-0 text-(--tone)" />
              <p className="min-w-0 flex-1 font-semibold">{toast.message}</p>
              {toast.link && (
                <Link to={toast.link.to} onClick={() => dismiss(toast.id)} className="inline-flex min-h-11 items-center font-bold text-ice underline">
                  {toast.link.label}
                </Link>
              )}
              <button type="button" aria-label="Cerrar aviso" onClick={() => dismiss(toast.id)} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-raised">
                <X aria-hidden className="size-5" />
              </button>
            </div>
          );
        })}
      </div>
    ),
    [toasts, dismiss],
  );
  return (
    <ToastContext value={push}>
      {children}
      {viewport}
    </ToastContext>
  );
}
