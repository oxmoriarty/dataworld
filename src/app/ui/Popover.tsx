import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button, type ButtonProps } from './Button';
import { cx } from './cx';

/** Closes on Escape (returning focus to the trigger) and on a press outside. */
export function useDismiss(
  open: boolean,
  close: () => void,
  container: React.RefObject<HTMLElement | null>,
  trigger: React.RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        close();
        trigger.current?.focus();
      }
    };
    const onPointer = (event: MouseEvent): void => {
      if (container.current && !container.current.contains(event.target as Node)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [open, close, container, trigger]);
}

interface PopoverProps {
  /** Text of the trigger button. */
  trigger: ReactNode;
  /** The accessible name of the popover. */
  label: string;
  children: ReactNode;
  triggerProps?: Omit<ButtonProps, 'children' | 'onClick' | 'ref'>;
  className?: string;
}

/** A button that opens a small floating panel. Focus moves in on open and back on close. */
export function Popover({ trigger, label, children, triggerProps, className }: PopoverProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useDismiss(
    open,
    () => {
      setOpen(false);
    },
    root,
    button,
  );
  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);
  return (
    <div ref={root} className="relative inline-block">
      <Button
        {...triggerProps}
        ref={button}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          setOpen((v) => !v);
        }}
      >
        {trigger}
      </Button>
      {open ? (
        <div
          ref={panel}
          id={id}
          role="dialog"
          aria-label={label}
          tabIndex={-1}
          className={cx(
            'dw-enter absolute left-0 top-full z-30 mt-2 min-w-56 rounded-panel border border-border bg-panel-raised p-4 text-fg shadow-overlay',
            className,
          )}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
