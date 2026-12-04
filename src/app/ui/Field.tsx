import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cx } from './cx';

const CONTROL =
  'block w-full rounded-control border border-border-strong bg-bg px-3 py-2 text-body text-fg ' +
  'placeholder:text-fg-muted transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-60 ' +
  'aria-[invalid=true]:border-2 aria-[invalid=true]:border-danger';

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cx(CONTROL, className)} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cx(CONTROL, 'min-h-24', className)} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={cx(CONTROL, className)}>
      {children}
    </select>
  );
}

/** What a control inside a `Field` receives. Spread it on the control. */
export interface FieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}

interface FieldProps {
  label: string;
  hint?: string;
  error?: string | null;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
}

/**
 * Label, optional hint, control and optional error, tied together with `aria-describedby`. It
 * replaces `FormField`: the markup and the "Error:" prefix are the same, so existing messages and
 * accessible names do not change.
 */
export function Field({ label, hint, error, className, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');
  const control: FieldControlProps = { id };
  if (describedBy !== '') control['aria-describedby'] = describedBy;
  if (error) control['aria-invalid'] = true;
  return (
    <div className={cx('space-y-1', className)}>
      <label htmlFor={id} className="block text-body font-medium text-fg">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-small text-fg-muted">
          {hint}
        </p>
      ) : null}
      {children(control)}
      {error ? (
        <p id={errorId} className="text-small font-medium text-danger">
          <span aria-hidden="true">Error: </span>
          {error}
        </p>
      ) : null}
    </div>
  );
}
