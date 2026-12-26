import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { X } from 'lucide-react';
import { newId } from '../../core/id.ts';

export interface Toast {
  message: string;
  tone?: 'info' | 'success' | 'error';
  link?: { to: string; label: string };
}

const TONES = { info: 'border-ice', success: 'border-ok', error: 'border-danger' } as const;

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
        {toasts.map((toast) => (
          <div key={toast.id} className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border bg-raised px-4 py-3 shadow-xl ${TONES[toast.tone ?? 'info']}`}>
            <p className="min-w-0 flex-1">{toast.message}</p>
            {toast.link && (
              <Link to={toast.link.to} onClick={() => dismiss(toast.id)} className="font-semibold text-ice underline">
                {toast.link.label}
              </Link>
            )}
            <button type="button" aria-label="Cerrar aviso" onClick={() => dismiss(toast.id)}>
              <X aria-hidden className="size-4" />
            </button>
          </div>
        ))}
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
