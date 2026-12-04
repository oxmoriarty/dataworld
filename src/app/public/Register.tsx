import { useRef, useState, type SyntheticEvent } from 'react';
import { useAuthService } from '../auth/AuthServiceContext';
import { setPendingEmail, setResendDeadline } from '../auth/pendingEmail';
import {
  normalizeEmail,
  normalizeFullName,
  validateConfirmation,
  validateEmail,
  validateFullName,
  validatePassword,
} from '../auth/validation';
import { Link } from '../router/Link';
import { useConnectionGate } from '../connectivityOnly';
import { Button, buttonClasses } from '../ui/Button';
import { Field, Input } from '../ui/Field';
import { AuthLayout } from './AuthLayout';

const RESEND_COOLDOWN_MS = 60_000;

type FieldName = 'fullName' | 'email' | 'password' | 'confirmation';
type Errors = Partial<Record<FieldName, string>>;

/** Registration (R-13.1). No wallet UI or request: the wallet is independent of the account. */
export default function RegisterView() {
  const gate = useConnectionGate('register');
  const auth = useAuthService();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const busy = useRef(false);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmationRef = useRef<HTMLInputElement>(null);
  const outcomeHeading = useRef<HTMLHeadingElement>(null);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (busy.current) return;
    const found: Errors = {};
    const checks: [FieldName, string | null][] = [
      ['fullName', validateFullName(fullName)],
      ['email', validateEmail(email)],
      ['password', validatePassword(password)],
      ['confirmation', validateConfirmation(password, confirmation)],
    ];
    for (const [field, message] of checks) if (message) found[field] = message;
    setErrors(found);
    setFailure(null);
    const first = checks.find(([, message]) => message !== null);
    if (first) {
      const target = {
        fullName: fullNameRef,
        email: emailRef,
        password: passwordRef,
        confirmation: confirmationRef,
      }[first[0]];
      target.current?.focus();
      return;
    }

    busy.current = true;
    setPending(true);
    try {
      const address = normalizeEmail(email);
      const result = await auth.register({
        fullName: normalizeFullName(fullName),
        email: address,
        password,
      });
      if (result.ok) {
        setPendingEmail(address);
        // The signup email counts as the first send, so Resend starts in cooldown.
        setResendDeadline(Date.now() + RESEND_COOLDOWN_MS);
        setPassword('');
        setConfirmation('');
        setSentTo(address);
        queueMicrotask(() => outcomeHeading.current?.focus());
      } else {
        setFailure(result.error.message);
      }
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  if (sentTo !== null) {
    return (
      <AuthLayout>
        <section aria-labelledby="view-title" className="dw-enter space-y-5 text-center">
          <div className="flex justify-center">
            <span className="inline-flex max-w-full items-center truncate rounded-full border border-border bg-bg-subtle px-3 py-1 text-small font-medium text-fg">
              {sentTo}
            </span>
          </div>
          <div className="space-y-2">
            <h1
              id="view-title"
              ref={outcomeHeading}
              tabIndex={-1}
              className="text-h2 font-semibold text-fg outline-none"
            >
              Check your email
            </h1>
            <p role="status" className="text-small text-fg-muted">
              We asked for a verification code to be sent to {sentTo}. Email can take a few minutes
              and may land in your spam folder. If you already have an account with this address, log
              in instead.
            </p>
          </div>
          <Link to="/verify-email" className={buttonClasses('primary', 'md', 'w-full')}>
            Enter your verification code
          </Link>
          <p className="text-small text-fg-muted">
            <Link to="/login" className="font-medium text-link hover:underline">
              Log in instead
            </Link>
          </p>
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
            Create an account
          </h1>
          <p className="text-small text-fg-muted">
            Read the{' '}
            <Link
              to="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-link hover:underline"
            >
              privacy notice (opens in a new tab)
            </Link>
            .
          </p>
        </div>

        <div role="alert" className="min-h-0 space-y-1">
          {errorCount > 0 ? (
            <p className="rounded-control bg-danger/10 px-3 py-2 text-small font-medium text-danger">
              {errorCount === 1
                ? '1 field needs attention.'
                : `${String(errorCount)} fields need attention.`}
            </p>
          ) : null}
          {failure ? (
            <p className="rounded-control bg-danger/10 px-3 py-2 text-small font-medium text-danger">
              {failure}
            </p>
          ) : null}
        </div>

        <form
          noValidate
          onSubmit={(event) => void submit(event)}
          aria-busy={pending}
          className="space-y-4"
        >
          <Field label="Full name" error={errors.fullName}>
            {(control) => (
              <Input
                {...control}
                name="fullName"
                autoComplete="name"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                }}
                ref={fullNameRef}
                disabled={pending}
                required
              />
            )}
          </Field>
          <Field label="Email address" error={errors.email}>
            {(control) => (
              <Input
                {...control}
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                }}
                ref={emailRef}
                disabled={pending}
                required
              />
            )}
          </Field>
          <Field label="Password" hint="8 to 72 characters." error={errors.password}>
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
          <Field label="Confirm password" error={errors.confirmation}>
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
            {pending ? 'Creating account' : 'Create account'}
          </Button>
          {gate.note}
        </form>

        <p className="text-center text-small text-fg-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-link hover:underline">
            Log in
          </Link>
        </p>
      </section>
    </AuthLayout>
  );
}
