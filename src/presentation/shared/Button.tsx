import type { ComponentProps } from 'react';

const VARIANTS = {
  primary: 'bg-amber text-navy hover:brightness-110',
  secondary: 'border border-line bg-raised text-ink hover:border-ice',
  ghost: 'text-ice hover:bg-raised',
  danger: 'border border-danger/60 text-danger hover:bg-danger/10',
} as const;

interface Props extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS;
  pending?: boolean;
}

export const buttonClass = (variant: keyof typeof VARIANTS = 'secondary') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant]}`;

export function Button({ variant, pending, disabled, className = '', children, ...props }: Props) {
  return (
    <button type="button" {...props} disabled={disabled || pending} aria-busy={pending || undefined}
      className={`${buttonClass(variant)} ${className}`}>
      {children}
      {pending && <span className="sr-only">Guardando</span>}
      {pending && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
    </button>
  );
}
