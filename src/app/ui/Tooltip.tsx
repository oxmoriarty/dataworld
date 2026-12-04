import { useId, useState, type ReactNode } from 'react';
import { cx } from './cx';

interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  /**
   * Link the tooltip to the control with `aria-describedby` through the wrapper. Turn off when the
   * text repeats the accessible name, as in `IconButton`.
   */
  describes?: boolean;
  className?: string;
}

/**
 * A short label that appears on hover and on keyboard focus, and goes away on Escape or when the
 * pointer and focus leave (WCAG 1.4.13). It is a hint only: nothing required is shown here alone.
 */
export function Tooltip({ content, children, describes = true, className }: TooltipProps) {
  const id = useId();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const open = (hover || focus) && !dismissed;
  return (
    <span
      className={cx('relative inline-flex', className)}
      aria-describedby={describes && open ? id : undefined}
      onMouseEnter={() => {
        setHover(true);
        setDismissed(false);
      }}
      onMouseLeave={() => {
        setHover(false);
      }}
      onFocus={() => {
        setFocus(true);
        setDismissed(false);
      }}
      onBlur={() => {
        setFocus(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setDismissed(true);
        }
      }}
    >
      {children}
      {open ? (
        <span
          role="tooltip"
          id={id}
          className="dw-enter pointer-events-none absolute left-1/2 top-full z-30 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-control border border-border bg-panel-raised px-2 py-1 text-caption text-fg shadow-overlay"
        >
          {content}
        </span>
      ) : null}
    </span>
  );
}
