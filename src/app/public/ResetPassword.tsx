import { useRef, useState, type SyntheticEvent } from 'react';
import { useAuthService } from '../auth/AuthServiceContext';
import { useCompleteReset } from '../auth/SessionActionsContext';
import { validateConfirmation, validatePassword } from '../auth/validation';
import { useLocation } from '../router/history';
import { Link } from '../router/Link';
import { createSessionStore, useOptionalSessionStore, useStoreSelector } from '../../state';
import { useConnectionGate } from '../connectivityOnly';
import { Button, buttonClasses } from '../ui/Button';
import { Field, Input } from '../ui/Field';
import { AuthLayout } from './AuthLayout';

type FieldName = 'password' | 'confirmation';
type Errors = Partial<Record<FieldName, string>>;

/** Used outside a session provider: never in recovery, so the form stays hidden. */
const NO_SESSION = createSessionStore();

const PARTIAL_FAILURE =
  'Your password may have been changed, but we could not finish. Log in with the new password. If that fails, request a new email.';
const LINK_FAILURE_PARAMS = ['error_code', 'error', 'error_description'] as const;

/**
 * True when the URL query or hash carries an Auth error. An expired, invalid or reused link
 * produces no auth event, so the page reads the error markers itself. Values are never shown.
 */
export function hasLinkError(search: string, hash: string): boolean {
  const sources = [search, hash].map((part) => new URLSearchParams(part.replace(/^[?#]/, '')));
  return sources.some((params) => LINK_FAILURE_PARAMS.some((name) => params.has(name)));
}

/**
 * Reset screen (R-13.7). The form exists only while the session store is in `recovery`. Without
 * it, or with an error in the link, the screen explains and offers a new email or login.
 */
export default function ResetPasswordView() {
  const gate = useConnectionGate('resetPassword');
  const auth = useAuthService();
  const completeReset = useCompleteReset();
  const store = useOptionalSessionStore() ?? NO_SESSION;
  const { search } = useLocation();
  const recovery = useStoreSelector(store, (state) => state.status === 'recovery');
  const linkError = hasLinkError(search, window.location.hash);

  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const busy = useRef(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmationRef = useRef<HTMLInputElement>(null);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (busy.current) return;
    const found: Errors = {};
    const passwordError = validatePassword(password);
    if (passwordError) found.password = passwordError;
    const confirmationError = validateConfirmation(password, confirmation);
    if (confirmationError) found.confirmation = confirmationError;
    setErrors(found);
    setFailure(null);
    if (found.password) {
      passwordRef.current?.focus();
      return;
    }
    if (found.confirmation) {
      confirmationRef.current?.focus();
      return;
    }
    busy.current = true;
    setPending(true);
    try {
      const result = await (
        completeReset ?? ((value: string) => auth.completePasswordReset(value))
      )(password);
      setPassword('');
      setConfirmation('');
      if (result.ok) setDone(true);
      else if (result.error.kind === 'weak_password' || result.error.kind === 'same_password') {
        setFailure(result.error.message);
      } else setFailure(PARTIAL_FAILURE);
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  if (done) {
    return (
      <AuthLayout>
        <section aria-labelledby="view-title" className="dw-enter space-y-4 text-center">
          <h1 id="view-title" className="text-h2 font-semibold text-fg">
            Reset your password
          </h1>
          <h2 className="text-body font-semibold text-success">Password changed</h2>
          <p role="status" className="text-small text-fg-muted">
            Your password has been changed. Other devices have been signed out.
          </p>
        </section>
      </AuthLayout>
    );
  }

  if (linkError || !recovery) {
    return (
      <AuthLayout>
        <section aria-labelledby="view-title" className="space-y-4 text-center">
          <h1 id="view-title" className="text-h2 font-semibold text-fg">
            Reset your password
          </h1>
          <h2 className="text-body font-semibold text-danger">This link is no longer valid</h2>
          <p role="alert" className="text-small text-fg-muted">
            The reset link has expired, was already used or is not valid. Links can stop working
            when an email scanner opens them first.
          </p>
          <div className="space-y-2 pt-1">
            <Link to="/forgot-password" className={buttonClasses('primary', 'md', 'w-full')}>
              Request a new email
            </Link>
            <p className="text-small text-fg-muted">
              <Link to="/login" className="font-medium text-link hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </section>
      </AuthLayout>
    );
  }

  const errorCount = Object.keys(errors).length;
  return (
    <AuthLayout>
      <section aria-labelledby="view-title" className="space-y-5">
        <div className="space-y-1 text-center">
          <h1 id="view-title" className="text-h2 font-semibold text-fg">
            Reset your password
          </h1>
          <h2 className="text-small font-normal text-fg-muted">Choose a new password</h2>
        </div>

        <div role="alert" className="min-h-0 space-y-2">
          {errorCount > 0 ? (
            <p className="rounded-control bg-danger/10 px-3 py-2 text-small font-medium text-danger">
              {errorCount === 1
                ? '1 field needs attention.'
                : `${String(errorCount)} fields need attention.`}
            </p>
          ) : null}
          {failure ? (
            <div className="space-y-1 rounded-control bg-danger/10 px-3 py-2 text-center text-small">
              <p className="font-medium text-danger">{failure}</p>
              <p>
                <Link to="/forgot-password" className="font-medium text-link hover:underline">
                  Request a new email
                </Link>
              </p>
            </div>
          ) : null}
        </div>

        <form
          noValidate
          onSubmit={(event) => void submit(event)}
          aria-busy={pending}
          className="space-y-4"
        >
          <Field label="New password" error={errors.password}>
            {(control) => (
              <Input
                {...control}
                name="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                }}
                ref={passwordRef}
                disabled={pending}
                required
              />
            )}
          </Field>
          <Field label="Repeat the new password" error={errors.confirmation}>
            {(control) => (
              <Input
                {...control}
                name="confirmation"
                type="password"
                autoComplete="new-password"
                value={confirmation}
                onChange={(event) => {
                  setConfirmation(event.target.value);
                }}
                ref={confirmationRef}
                disabled={pending}
                required
              />
            )}
          </Field>
          <Button
            type="submit"
            variant="primary"
            loading={pending}
            disabled={pending || gate.blocked}
            className="w-full"
            {...gate.describedBy}
          >
            {pending ? 'Saving' : 'Change password'}
          </Button>
          {gate.note}
        </form>
      </section>
    </AuthLayout>
  );
}
