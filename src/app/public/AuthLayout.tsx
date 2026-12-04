import type { ReactNode } from 'react';
import { Logo } from '../ui/Logo';

interface AuthLayoutProps {
  children: ReactNode;
  /** Optional left header control (e.g. a back arrow link) while keeping the logo centered. */
  headerLeft?: ReactNode;
}

/**
 * Shared layout for authentication pages: a centered card on the soft ambient hero background,
 * with the logo centered inside the top of the card (matching the minimal Loop/Microsoft auth
 * flow). Supports an optional back control on the top-left of the card header.
 */
export function AuthLayout({ children, headerLeft }: AuthLayoutProps) {
  return (
    <div className="dw-hero-bg relative isolate flex flex-1 items-center justify-center overflow-hidden px-[var(--dw-gutter)] py-10 sm:py-16">
      <div className="dw-enter w-full max-w-[420px]">
        <div className="rounded-dialog border border-border bg-panel/95 p-7 shadow-overlay backdrop-blur-sm sm:p-9">
          <div className="mb-6 grid grid-cols-[2rem_1fr_2rem] items-center">
            <div className="flex items-center justify-start">{headerLeft ?? null}</div>
            <div className="flex justify-center">
              <Logo size="md" />
            </div>
            <div aria-hidden="true" />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
