import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface Props {
  title: ReactNode;
  variant: 'drawer' | 'full' | 'modal';
  onClose: () => void;
  children: ReactNode;
  /** Stays in view under the scrolled content. */
  footer?: ReactNode;
}

/** Native modal dialog: traps focus and handles Escape; focus returns to the opener on unmount. */
export function Dialog({ title, variant, onClose, children, footer }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement as HTMLElement | null;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      dialog?.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  return (
    <dialog ref={ref} className={variant} aria-labelledby={titleId}
      // The browser may close it anyway on a repeated Escape: keep the route in step.
      onClose={(event) => {
        if (event.target === ref.current && !ref.current?.open) onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}>
      <div className={`flex flex-col ${variant === 'modal' ? 'max-h-full' : 'h-full'}`}>
        <header className="flex items-center justify-between gap-3 border-b border-line bg-overlay px-4 py-3">
          <h2 id={titleId} className="font-display text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-raised">
            <X aria-hidden />
          </button>
        </header>
        <div data-scroll className="@container min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        {footer && (
          <footer className="border-t border-line bg-overlay p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-overlay">{footer}</footer>
        )}
      </div>
    </dialog>
  );
}
