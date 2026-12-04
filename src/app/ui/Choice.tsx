import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';

interface ChoiceProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> {
  label: ReactNode;
  hint?: string;
}

function Choice({
  type,
  label,
  hint,
  className,
  ...rest
}: ChoiceProps & { type: 'checkbox' | 'radio' }) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={cx('flex items-start gap-2', className)}>
      <input
        {...rest}
        id={id}
        type={type}
        aria-describedby={
          [rest['aria-describedby'], hint ? hintId : undefined].filter(Boolean).join(' ') ||
          undefined
        }
        className="mt-1 size-4 shrink-0 accent-accent disabled:cursor-not-allowed disabled:opacity-60"
      />
      <div>
        <label htmlFor={id} className="text-body text-fg">
          {label}
        </label>
        {hint ? (
          <p id={hintId} className="text-small text-fg-muted">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function Checkbox(props: ChoiceProps) {
  return <Choice {...props} type="checkbox" />;
}

export function Radio(props: ChoiceProps) {
  return <Choice {...props} type="radio" />;
}

/** An on/off setting. A checkbox with `role="switch"`, so it keeps native keyboard behaviour. */
export function Switch({ label, hint, className, ...rest }: ChoiceProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={cx('flex items-start gap-3', className)}>
      <span className="relative mt-0.5 inline-flex h-6 w-10 shrink-0">
        <input
          {...rest}
          id={id}
          type="checkbox"
          role="switch"
          aria-describedby={
            [rest['aria-describedby'], hint ? hintId : undefined].filter(Boolean).join(' ') ||
            undefined
          }
          className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-border-strong bg-bg-subtle transition-colors duration-base peer-checked:bg-accent peer-disabled:opacity-60 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus"
        />
        <span
          aria-hidden="true"
          className="absolute left-1 top-1 size-4 rounded-full bg-fg-muted transition-transform duration-base ease-out peer-checked:translate-x-4 peer-checked:bg-accent-fg peer-disabled:opacity-60"
        />
      </span>
      <div>
        <label htmlFor={id} className="text-body text-fg">
          {label}
        </label>
        {hint ? (
          <p id={hintId} className="text-small text-fg-muted">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}
