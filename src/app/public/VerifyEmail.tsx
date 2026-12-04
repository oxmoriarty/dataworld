import { useEffect, useId, useRef, useState, type SyntheticEvent } from 'react';
import { useAuthService } from '../auth/AuthServiceContext';
import {
  clearHandoff,
  getPendingEmail,
  getResendDeadline,
  setResendDeadline,
  setVerifiedHandoff,
} from '../auth/pendingEmail';
import {
  CODE_LENGTH,
  normalizeCode,
  normalizeEmail,
  validateCode,
  validateEmail,
} from '../auth/validation';
import { navigate } from '../router/history';
import { useConnectionGate } from '../connectivityOnly';
import { Button } from '../ui/Button';
import { cx } from '../ui/cx';
import { Field, Input } from '../ui/Field';
import { AuthLayout } from './AuthLayout';

const SIGN_IN_WAIT_MS = 8000;

export const RESEND_COOLDOWN_SECONDS = 60;

/** Counts down whole seconds from a deadline, so a throttled timer cannot stretch the wait. */
function useCooldown(): { secondsLeft: number; start: () => void } {
  const [deadline, setDeadline] = useState<number | null>(() => {
    const saved = getResendDeadline();
    return saved > Date.now() ? saved : null;
  });
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (deadline === null) return undefined;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) setDeadline(null);
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => {
      clearInterval(timer);
    };
  }, [deadline]);

  return {
    secondsLeft,
    start: () => {
      const next = Date.now() + RESEND_COOLDOWN_SECONDS * 1000;
      setResendDeadline(next);
      setDeadline(next);
    },
  };
}

type Notice = { kind: 'error' | 'info'; text: string } | null;

/** Email verification by 6-digit code (R-13.1 AC4 to AC8). No wallet UI or request. */
export default function VerifyEmailView() {
  const verifyGate = useConnectionGate('verifyEmail');
  const resendGate = useConnectionGate('resendCode');
  const auth = useAuthService();
  const [email, setEmail] = useState(() => getPendingEmail());
  const [code, setCode] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [codeFocused, setCodeFocused] = useState(false);
  const verifyBusy = useRef(false);
  const resendBusy = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const cooldown = useCooldown();
  const codeId = useId();
  const codeErrorId = `${codeId}-error`;
  // Focus moves after the inputs are enabled again, because a disabled input cannot take focus.
  const [codeFocusRequests, setCodeFocusRequests] = useState(0);
  useEffect(() => {
    if (codeFocusRequests > 0) codeRef.current?.focus();
  }, [codeFocusRequests]);

  // If the session store never follows a signed_in outcome, give the form back.
  useEffect(() => {
    if (!signedIn) return undefined;
    const timer = setTimeout(() => {
      setSignedIn(false);
      setNotice({
        kind: 'error',
        text: 'Your email is verified, but sign-in did not finish. Log in to continue.',
      });
    }, SIGN_IN_WAIT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [signedIn]);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (verifyBusy.current) return;
    const emailProblem = validateEmail(email);
    const codeProblem = validateCode(code);
    setEmailError(emailProblem);
    setCodeError(codeProblem);
    setNotice(null);
    if (emailProblem) {
      emailRef.current?.focus();
      return;
    }
    if (codeProblem) {
      codeRef.current?.focus();
      return;
    }

    verifyBusy.current = true;
    setVerifying(true);
    try {
      const result = await auth.verifyEmailCode(normalizeEmail(email), normalizeCode(code));
      if (!result.ok) {
        if (result.error.kind === 'invalid_code') {
          setCodeError(
            `${result.error.message} Check the digits, or request a new code. A code works once.`,
          );
          setCodeFocusRequests((count) => count + 1);
        } else {
          // Not a problem with the digits, so the code field is not marked invalid.
          setNotice({ kind: 'error', text: result.error.message });
        }
        return;
      }
      setCode('');
      clearHandoff();
      if (result.value.status === 'signed_in') {
        // The session store changes and the route guard leaves this page.
        setSignedIn(true);
      } else {
        setVerifiedHandoff(true);
        navigate('/login?verified=1', { replace: true });
      }
    } finally {
      verifyBusy.current = false;
      setVerifying(false);
    }
  };

  const resend = async () => {
    if (resendBusy.current || cooldown.secondsLeft > 0) return;
    const emailProblem = validateEmail(email);
    setEmailError(emailProblem);
    setNotice(null);
    if (emailProblem) {
      emailRef.current?.focus();
      return;
    }
    resendBusy.current = true;
    setResending(true);
    try {
      const result = await auth.resendVerification(normalizeEmail(email));
      if (result.ok) {
        cooldown.start();
        setNotice({
          kind: 'info',
          text: 'A new code was requested. Email can take a few minutes and may land in your spam folder.',
        });
      } else {
        if (result.error.kind === 'rate_limited') cooldown.start();
        setNotice({ kind: 'error', text: result.error.message });
      }
    } finally {
      resendBusy.current = false;
      setResending(false);
    }
  };

  const pending = verifying || signedIn;
  const waiting = cooldown.secondsLeft > 0;
  const digits = normalizeCode(code).slice(0, CODE_LENGTH);

  return (
    <AuthLayout>
      <section aria-labelledby="view-title" className="space-y-5">
        <div className="space-y-2 text-center">
          <h1 id="view-title" className="text-h2 font-semibold text-fg">
            Verify your email
          </h1>
          <p className="text-small text-fg-muted">
            Enter the {String(CODE_LENGTH)}-digit code from the verification email. It may take a
            few minutes or land in your spam folder.
          </p>
        </div>

        <div role="status" className="min-h-0">
          {signedIn ? (
            <p className="rounded-control bg-success/15 px-3 py-2 text-center text-small font-medium text-success">
              Email verified. Signing you in.
            </p>
          ) : null}
          {notice?.kind === 'info' ? (
            <p className="rounded-control bg-accent-soft px-3 py-2 text-center text-small text-fg">
              {notice.text}
            </p>
          ) : null}
        </div>
        <div role="alert" className="min-h-0">
          {notice?.kind === 'error' ? (
            <p className="rounded-control bg-danger/10 px-3 py-2 text-center text-small font-medium text-danger">
              {notice.text}
            </p>
          ) : null}
        </div>

        <form
          noValidate
          onSubmit={(event) => void submit(event)}
          aria-busy={pending}
          className="space-y-5"
        >
          <Field label="Email address" error={emailError}>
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

          <div className="space-y-2">
            <label htmlFor={codeId} className="block text-center text-small font-medium text-fg">
              Verification code
            </label>
            <div className="relative mx-auto flex max-w-[300px] items-center justify-center">
              <input
                id={codeId}
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={CODE_LENGTH + 2}
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                }}
                onFocus={() => {
                  setCodeFocused(true);
                }}
                onBlur={() => {
                  setCodeFocused(false);
                }}
                ref={codeRef}
                disabled={pending}
                required
                aria-invalid={codeError ? true : undefined}
                aria-describedby={codeError ? codeErrorId : undefined}
                className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
              />
              <div aria-hidden="true" className="flex items-center justify-center gap-1.5">
                {Array.from({ length: CODE_LENGTH }, (_, i) => {
                  const char = digits[i] ?? '';
                  const isActiveSlot =
                    codeFocused &&
                    (i === digits.length || (digits.length >= CODE_LENGTH && i === CODE_LENGTH - 1));
                  return (
                    <div
                      key={i}
                      className={cx(
                        'flex h-12 w-10 items-center justify-center rounded-control border bg-bg font-mono text-h3 font-semibold text-fg transition-all duration-fast',
                        i === 3 && 'ml-2',
                        codeError
                          ? 'border-2 border-danger'
                          : isActiveSlot
                            ? 'scale-[1.04] border-accent ring-2 ring-focus/30'
                            : char
                              ? 'border-border-strong'
                              : 'border-border',
                        char && 'dw-otp-pop',
                      )}
                    >
                      {char || (isActiveSlot ? <span className="h-5 w-0.5 animate-pulse bg-accent" /> : null)}
                    </div>
                  );
                })}
              </div>
            </div>
            {codeError ? (
              <p id={codeErrorId} className="text-center text-small font-medium text-danger">
                <span aria-hidden="true">Error: </span>
                {codeError}
              </p>
            ) : null}
          </div>

          <div className="space-y-3">
            <Button
              type="submit"
              variant="primary"
              loading={verifying}
              disabled={pending || verifyGate.blocked}
              className="w-full"
              {...verifyGate.describedBy}
            >
              {verifying ? 'Verifying' : 'Verify email'}
            </Button>
            {verifyGate.note}

            <div className="flex flex-col items-center gap-1.5 text-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                loading={resending}
                disabled={pending || resending || waiting || resendGate.blocked}
                {...resendGate.describedBy}
                onClick={() => void resend()}
              >
                Resend code
              </Button>
              {resendGate.note}
              {waiting ? (
                <span className="text-caption text-fg-muted tabular-nums">
                  You can request another code in {String(cooldown.secondsLeft)} s.
                </span>
              ) : null}
            </div>
          </div>
        </form>
      </section>
    </AuthLayout>
  );
}
