import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from './cx';

export type BadgeTone = 'neutral' | 'accent';
export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const BADGE: Record<BadgeTone, string> = {
  neutral: 'border border-border bg-bg-subtle text-fg-muted',
  accent: 'bg-accent-soft text-link',
};

/** A small text label. For a status use `StatusChip`, which always carries an icon. */
export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full px-2 py-0.5 text-caption font-medium tabular-nums',
        BADGE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS: Record<StatusTone, string> = {
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/15 text-danger',
  info: 'bg-info/15 text-info',
  neutral: 'border border-border bg-bg-subtle text-fg-muted',
};

interface StatusChipProps {
  tone: StatusTone;
  /** Required: a status is never shown by colour alone (R-1.5 AC3). */
  icon: LucideIcon;
  children: ReactNode;
  className?: string;
}

export function StatusChip({ tone, icon: Icon, children, className }: StatusChipProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-small font-medium tabular-nums',
        STATUS[tone],
        className,
      )}
    >
      <Icon aria-hidden="true" size={14} className="shrink-0" />
      <span>{children}</span>
    </span>
  );
}
