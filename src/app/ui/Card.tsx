import { useId, type HTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={cx('rounded-panel border border-border bg-panel p-5 shadow-panel', className)}
    />
  );
}

interface PanelProps {
  title: string;
  /** Heading level of the title. The page title is level 1, so panels start at 2. */
  level?: 2 | 3 | 4;
  /** Controls on the right of the header row. */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** A card with a header row (title and actions) for dashboard-style grids. */
export function Panel({ title, level = 2, actions, children, className }: PanelProps) {
  const titleId = useId();
  const Heading = `h${String(level)}` as 'h2' | 'h3' | 'h4';
  return (
    <section
      aria-labelledby={titleId}
      className={cx('rounded-panel border border-border bg-panel shadow-panel', className)}
    >
      <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
        <Heading id={titleId} className="text-body font-semibold text-fg">
          {title}
        </Heading>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}
