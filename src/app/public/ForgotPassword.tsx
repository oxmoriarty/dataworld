import { ArrowLeft } from 'lucide-react';
import { useRef, useState, type SyntheticEvent } from 'react';
import { useAuthService } from '../auth/AuthServiceContext';
import { normalizeEmail, validateEmail } from '../auth/validation';
import { Link } from '../router/Link';
import { authFailure } from '../../services/auth';
import { useConnectionGate } from '../connectivityOnly';
import { Button } from '../ui/Button';
import { Field, Input } from '../ui/Field';
import { AuthLayout } from './AuthLayout';

/** Shown for every accepted request, so it never says whether the address has an account. */
export const RESET_REQUESTED_MESSAGE = 'If an account exists, you will receive an email';

const SHOWN_FAILURES = new Set(['network', 'cloud_unavailable', 'rate_limited']);

/**
 * Password recovery request (R-13.7 AC1). The outcome is the same for known and unknown
 * addresses. Only connectivity and rate-limit failures are reported, with fixed text.
 */
export default function ForgotPasswordView() {
  const gate = useConnectionGate('forgotPassword');
  const auth = useAuthService();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [requested, setRequested] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (busy.current) return;
    const problem = validateEmail(email);
    setError(problem);
    setFailure(null);
    setRequested(false);
    if (problem) {
      emailRef.current?.focus();
      return;
    }
    busy.current = true;
    setPending(true);
    try {
      const result = await auth.requestPasswordReset(normalizeEmail(email));
      if (result.ok) setRequested(true);
      else
        setFailure(
          SHOWN_FAILURES.has(result.error.kind)
            ? result.error.message
            : authFailure('unknown').message,
        );
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  return (
    <AuthLayout
      headerLeft={
        <Link
          to="/login"
          aria-label="Back"
          className="inline-flex size-8 items-center justify-center rounded-full text-fg-muted transition-colors duration-fast hover:bg-accent-soft hover:text-fg"
        >
          <ArrowLeft size={16} />
        </Link>
      }
    >
      <section aria-labelledby="view-title" className="space-y-5">
        <div className="space-y-1 text-center">
          <h1 id="view-title" className="text-h2 font-semibold text-fg">
            Forgot your password
          </h1>
          <p className="text-small text-fg-muted">
            Tell us the address you registered with and we will send a link to choose a new
            password.
          </p>
        </div>

        <div role="alert" className="min-h-0">
          {failure ? (
            <p className="rounded-control bg-danger/10 px-3 py-2 text-center text-small font-medium text-danger">
              {failure}
            </p>
          ) : null}
        </div>
        <div role="status" className="min-h-0">
          {requested ? (
            <p className="rounded-control bg-accent-soft px-3 py-2 text-center text-small font-medium text-fg">
              {RESET_REQUESTED_MESSAGE}.
            </p>
          ) : null}
        </div>

        <form
          noValidate
          onSubmit={(event) => void submit(event)}
          aria-busy={pending}
          className="space-y-4"
        >
          <Field label="Email address" error={error}>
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
          <Button
            type="submit"
            variant="primary"
            loading={pending}
            disabled={pending || gate.blocked}
            className="w-full"
            {...gate.describedBy}
          >
            {pending ? 'Sending' : 'Send reset email'}
          </Button>
          {gate.note}
        </form>

        <p className="text-center text-small text-fg-muted">
          <Link to="/login" className="font-medium text-link hover:underline">
            Back to log in
          </Link>
        </p>
      </section>
    </AuthLayout>
  );
}
