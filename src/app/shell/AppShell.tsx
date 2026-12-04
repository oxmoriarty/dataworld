import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from '../router/Link';
import { Header, type ShellVariant } from './Header';

interface AppShellProps {
  variant: ShellVariant;
  /** Changes on navigation; focus moves to the main landmark so keyboard and screen reader users land on the new view. */
  routeKey?: string;
  /**
   * `bleed` lets the page draw edge to edge (auth pages). `hero` is one full-height screen with no
   * header, footer or skip link (the landing page). Default `page`.
   */
  layout?: 'page' | 'bleed' | 'hero';
  children: ReactNode;
}

export function AppShell({ variant, routeKey, layout = 'page', children }: AppShellProps) {
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    main.current?.focus();
  }, [routeKey]);

  if (layout === 'hero') {
    return (
      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className="h-dvh w-full overflow-hidden bg-bg text-fg outline-none"
      >
        {children}
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      <a
        href="#main"
        className="sr-only print:hidden focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-fg"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to main content
      </a>
      <Header variant={variant} />
      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className={
          layout === 'bleed'
            ? 'flex w-full flex-1 flex-col outline-none'
            : 'mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none'
        }
      >
        {children}
      </main>
      <footer className="border-t border-border print:hidden">
        <div className="mx-auto max-w-6xl px-4 py-4 text-sm">
          <Link to="/privacy" className="font-medium text-link underline">
            Privacy notice
          </Link>
        </div>
      </footer>
    </div>
  );
}
