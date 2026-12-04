import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button, type ButtonProps } from './Button';
import { cx } from './cx';
import { useDismiss } from './Popover';

export interface MenuItem {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  tone?: 'default' | 'danger';
}

interface MenuProps {
  /** Content of the trigger button. */
  trigger: ReactNode;
  /** The accessible name of the menu. */
  label: string;
  items: readonly MenuItem[];
  triggerProps?: Omit<ButtonProps, 'children' | 'onClick' | 'ref'>;
}

/**
 * An action menu. The trigger is a button with `aria-haspopup="menu"`. Down arrow, Up arrow, Home
 * and End move between items, Enter or Space activates, Escape closes and returns focus, and Tab
 * closes. Activating an item closes the menu and returns focus to the trigger.
 */
export function Menu({ trigger, label, items, triggerProps }: MenuProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const close = (): void => {
    setOpen(false);
  };
  useDismiss(open, close, root, button);

  const enabledItems = (): HTMLButtonElement[] =>
    [...(list.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])].filter(
      (el) => !el.disabled,
    );
  useEffect(() => {
    if (open) enabledItems()[0]?.focus();
  }, [open]);

  const onKeyDown = (event: KeyboardEvent): void => {
    const all = enabledItems();
    const index = all.indexOf(document.activeElement as HTMLButtonElement);
    let next: HTMLButtonElement | undefined;
    if (event.key === 'ArrowDown') next = all[(index + 1) % all.length];
    else if (event.key === 'ArrowUp') next = all[(index - 1 + all.length) % all.length];
    else if (event.key === 'Home') next = all[0];
    else if (event.key === 'End') next = all[all.length - 1];
    else if (event.key === 'Tab') {
      close();
      return;
    } else return;
    event.preventDefault();
    next?.focus();
  };

  return (
    <div ref={root} className="relative inline-block">
      <Button
        {...triggerProps}
        ref={button}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          setOpen((v) => !v);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {trigger}
      </Button>
      {open ? (
        <div
          ref={list}
          id={id}
          role="menu"
          aria-label={label}
          onKeyDown={onKeyDown}
          className="dw-enter absolute left-0 top-full z-30 mt-2 min-w-48 rounded-panel border border-border bg-panel-raised p-1 shadow-overlay"
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                close();
                button.current?.focus();
                item.onSelect();
              }}
              className={cx(
                'flex w-full items-center rounded-control px-3 py-2 text-left text-body transition-colors duration-fast hover:bg-accent-soft focus-visible:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-60',
                item.tone === 'danger' ? 'text-danger' : 'text-fg',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
