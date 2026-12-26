import type { ComponentProps, ReactNode } from 'react';

const VARIANTS = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
} as const;

interface Props extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS;
  /** Passing it, even as false, keeps room for the busy text so the width never jumps. */
  pending?: boolean;
  /** Shown instead of the content while pending; null only disables. */
  pendingText?: ReactNode;
}

export const buttonClass = (variant: keyof typeof VARIANTS = 'secondary') => `btn ${VARIANTS[variant]}`;

export function Button({ variant, pending, pendingText = 'Guardando…', disabled, className = '', children, ...props }: Props) {
  const swaps = pending !== undefined && pendingText !== null;
  return (
    <button type="button" {...props} disabled={disabled || pending} aria-busy={pending || undefined}
      className={`${buttonClass(variant)} ${className}`}>
      {swaps ? (
        <span className="grid place-items-center">
          <span className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-2 ${pending ? 'invisible' : ''}`}>
            {children}
          </span>
          <span className={`col-start-1 row-start-1 ${pending ? '' : 'invisible'}`}>{pendingText}</span>
        </span>
      ) : children}
    </button>
  );
}
