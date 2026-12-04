import { Loader2 } from 'lucide-react';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from './cx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-hover',
  secondary: 'border border-border-strong bg-panel text-fg hover:bg-accent-soft',
  ghost: 'text-fg hover:bg-accent-soft',
  danger: 'border border-danger text-danger hover:bg-danger/15',
};
const SIZE: Record<ButtonSize, string> = {
  sm: 'min-h-8 px-3 text-small',
  md: 'min-h-10 px-4 text-body',
};

export function buttonClasses(variant: ButtonVariant, size: ButtonSize, extra?: string): string {
  return cx(
    'relative inline-flex select-none items-center justify-center gap-2 rounded-control font-medium',
    'transition-colors duration-fast ease-out active:translate-y-px',
    'disabled:cursor-not-allowed disabled:opacity-60',
    VARIANT[variant],
    SIZE[size],
    extra,
  );
}

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner over the label. The label stays in the layout, so the width does not change. */
  loading?: boolean;
  /**
   * Why the button is disabled, as visible text next to it (R-16.4). Passing it disables the button
   * and links the text with `aria-describedby`. A tooltip alone is never enough.
   */
  disabledReason?: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabledReason,
  className,
  disabled,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const reasonId = useId();
  const hasReason =
    disabledReason !== undefined && disabledReason !== null && disabledReason !== false;
  const describedBy = [rest['aria-describedby'], hasReason ? reasonId : null]
    .filter(Boolean)
    .join(' ');
  const button = (
    <button
      {...rest}
      type={type}
      disabled={disabled === true || hasReason}
      aria-busy={loading || undefined}
      aria-describedby={describedBy === '' ? undefined : describedBy}
      className={buttonClasses(variant, size, className)}
    >
      <span className={cx('inline-flex items-center gap-2', loading && 'opacity-0')}>
        {children}
      </span>
      {loading ? (
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
          <Loader2 size={16} className="animate-spin" />
        </span>
      ) : null}
    </button>
  );
  if (!hasReason) return button;
  return (
    <span className="inline-flex flex-col items-start gap-1">
      {button}
      <span id={reasonId} className="text-small text-fg-muted">
        {disabledReason}
      </span>
    </span>
  );
}
