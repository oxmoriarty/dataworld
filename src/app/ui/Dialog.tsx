import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cx } from './cx';
import { IconButton } from './IconButton';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Optional description, linked with `aria-describedby`. */
  description?: string;
  children?: ReactNode;
  /** Buttons at the bottom, such as Cancel and Confirm. */
  footer?: ReactNode;
  /** Close when the backdrop is pressed. Turn off for confirmations. Default true. */
  dismissOnBackdrop?: boolean;
  /** Where the surface sits. `Drawer` uses `right`. */
  placement?: 'center' | 'right';
  /** Show the close button in the header. Default true. */
  closeButton?: boolean;
}

/**
 * A modal dialog on the native `<dialog>` element: the browser traps focus, makes the page behind
 * inert, closes on Escape and returns focus to the control that opened it. Where `showModal` is
 * missing (older test environments) it falls back to the `open` attribute and restores focus by hand.
 * Entering fades and rises (reduced motion removes the movement); leaving is immediate.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  dismissOnBackdrop = true,
  placement = 'center',
  closeButton = true,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const previous = useRef<Element | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      previous.current = document.activeElement;
      if (typeof el.showModal === 'function') el.showModal();
      else {
        el.setAttribute('open', '');
        el.querySelector<HTMLElement>('button, [href], input, select, textarea')?.focus();
      }
    } else if (!open && el.open) {
      if (typeof el.close === 'function') el.close();
      else el.removeAttribute('open');
      (previous.current as HTMLElement | null)?.focus();
    }
  }, [open]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onCancel = (event: Event): void => {
      event.preventDefault();
      onClose();
    };
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    el.addEventListener('cancel', onCancel);
    if (open) document.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('cancel', onCancel);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose, open]);

  const drawer = placement === 'right';
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onMouseDown={(event) => {
        if (dismissOnBackdrop && event.target === ref.current) onClose();
      }}
      className={cx(
        'dw-enter m-auto bg-panel-raised p-0 text-fg shadow-overlay backdrop:bg-noir/60',
        drawer
          ? 'dw-enter-side ml-auto mr-0 h-dvh max-h-none w-full max-w-md rounded-l-dialog border-l border-border'
          : 'w-full max-w-lg rounded-dialog border border-border',
      )}
    >
      {open ? (
        <div className={cx('flex flex-col', drawer && 'h-full')}>
          <header className="flex items-start justify-between gap-4 px-6 pt-5">
            <h2 id={titleId} className="text-h3 font-semibold text-fg">
              {title}
            </h2>
            {closeButton ? (
              <IconButton
                label="Close"
                size="sm"
                icon={<X size={16} />}
                onClick={onClose}
                className="-mr-2 -mt-1"
              />
            ) : null}
          </header>
          {description ? (
            <p id={descId} className="px-6 pt-1 text-small text-fg-muted">
              {description}
            </p>
          ) : null}
          <div className={cx('px-6 py-4', drawer && 'flex-1 overflow-y-auto')}>{children}</div>
          {footer ? (
            <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-6 py-4">
              {footer}
            </footer>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}

/** A dialog that slides in from the right edge. */
export function Drawer(props: Omit<DialogProps, 'placement'>) {
  return <Dialog {...props} placement="right" />;
}
