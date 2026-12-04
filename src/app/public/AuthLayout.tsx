import type { ReactNode } from 'react';
import { Logo } from '../ui/Logo';

/**
 * The shared layout of the authentication pages (ui-redesign UI-6, design 7): a centred card of at
 * most 420 px on the hero background, without the graph, with the logo above it. The privacy link
 * is in the shell footer. Presentation only: the page inside decides what it shows.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate flex flex-1 justify-center overflow-hidden px-[var(--dw-gutter)] py-10 sm:py-16">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 [background-image:var(--dw-brand-glow)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-60 [background-image:var(--dw-dot-grid)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,var(--color-noir),transparent_85%)]"
      />
      <div className="w-full max-w-[420px] space-y-6">
        <div className="flex justify-center">
          <Logo size="lg" />
        </div>
        <div className="rounded-panel border border-border bg-panel p-6 shadow-panel sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
