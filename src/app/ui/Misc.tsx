import type { LucideIcon } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** The next action, such as a button or link. */
  action?: ReactNode;
  /** Heading level of the title. Default 2. */
  level?: 2 | 3 | 4;
  className?: string;
}

/** An empty view that says what is missing and points to the next action. */
export function EmptyState({
  title,
  description,
  icon: Icon,
  action,
  level = 2,
  className,
}: EmptyStateProps) {
  const Heading = `h${String(level)}` as 'h2' | 'h3' | 'h4';
  return (
    <div
      className={cx(
        'flex flex-col items-center gap-3 rounded-panel border border-dashed border-border-strong px-6 py-10 text-center',
        className,
      )}
    >
      {Icon ? <Icon aria-hidden="true" size={28} className="text-link" /> : null}
      <Heading className="text-h3 font-semibold text-fg">{title}</Heading>
      {description ? <p className="max-w-prose text-body text-fg-muted">{description}</p> : null}
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}

/** A grey block that stands in for content while it loads. Hidden from assistive technology. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx('animate-pulse rounded-control bg-accent-soft', className ?? 'h-4 w-full')}
    />
  );
}

interface ProgressProps {
  /** The accessible name. Required. */
  label: string;
  /** 0 to `max`. Leave out for an indeterminate bar. */
  value?: number;
  max?: number;
  className?: string;
}

export function Progress({ label, value, max = 100, className }: ProgressProps) {
  const determinate = value !== undefined;
  const share = determinate ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={determinate ? 0 : undefined}
      aria-valuemax={determinate ? max : undefined}
      aria-valuenow={determinate ? value : undefined}
      className={cx('h-2 w-full overflow-hidden rounded-full bg-accent-soft', className)}
    >
      <div
        className={cx(
          'h-full rounded-full bg-accent transition-[width] duration-base ease-out',
          !determinate && 'w-1/3 animate-pulse',
        )}
        style={determinate ? { width: `${String(share)}%` } : undefined}
      />
    </div>
  );
}

/** A keyboard key or shortcut. */
export function Kbd({ className, ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      {...rest}
      className={cx(
        'inline-flex min-w-5 items-center justify-center rounded-[4px] border border-border-strong bg-bg-subtle px-1.5 py-0.5 font-mono text-caption text-fg-muted',
        className,
      )}
    />
  );
}

export function Divider({
  orientation = 'horizontal',
  className,
}: {
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}) {
  return orientation === 'vertical' ? (
    <div
      role="separator"
      aria-orientation="vertical"
      className={cx('w-px self-stretch bg-border', className)}
    />
  ) : (
    <hr className={cx('h-px border-0 bg-border', className)} />
  );
}
