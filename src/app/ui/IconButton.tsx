import type { ReactNode } from 'react';
import { buttonClasses, type ButtonProps } from './Button';
import { cx } from './cx';
import { Tooltip } from './Tooltip';

export interface IconButtonProps extends Omit<
  ButtonProps,
  'children' | 'loading' | 'disabledReason' | 'aria-label'
> {
  /** The accessible name. Also shown as a tooltip. Required, because the button has no text. */
  label: string;
  /** An icon element. It is hidden from assistive technology. */
  icon: ReactNode;
}

export function IconButton({
  label,
  icon,
  variant = 'ghost',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <Tooltip content={label} describes={false}>
      <button
        {...rest}
        type={type}
        aria-label={label}
        className={buttonClasses(
          variant,
          size,
          cx(size === 'sm' ? 'min-w-8 px-0' : 'min-w-10 px-0', className),
        )}
      >
        <span aria-hidden="true" className="inline-flex">
          {icon}
        </span>
      </button>
    </Tooltip>
  );
}
