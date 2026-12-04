import { useState } from 'react';
import { WorldSwitcher } from '../worlds/WorldSwitcher';
import { Link } from '../router/Link';
import { useLocation } from '../router/history';
import { LogoutControls } from '../auth/LogoutControls';
import { ThemeControl } from '../theme/ThemeControl';
import { Logo } from '../ui/Logo';
import { appNav } from './nav';
import { CloudNotices } from './CloudNotices';
import { SessionBanner } from './SessionBanner';
import { SyncConflicts } from '../sync/ConflictDialog';
import { IntegrityNotice } from '../sync/IntegrityNotice';
import { OperationIssues } from '../sync/OperationIssues';
import { DeletedInCloudNotice, SyncDetails, SyncStatus } from './SyncStatus';
import { WalletChip } from './WalletChip';

export type ShellVariant = 'public' | 'app';

const publicNav = [
  { to: '/login', label: 'Log in' },
  { to: '/register', label: 'Register' },
];

const linkClass =
  'rounded-full px-3.5 py-1.5 text-small font-medium text-fg-muted transition-colors duration-fast hover:bg-accent-soft hover:text-fg aria-[current=page]:bg-accent-soft aria-[current=page]:text-fg';

const chipClass =
  'inline-flex min-h-8 items-center gap-2 rounded-full border border-border bg-panel px-3 text-small text-fg-muted transition-colors duration-fast hover:border-border-strong hover:text-fg';

export function Header({ variant }: { variant: ShellVariant }) {
  const { pathname } = useLocation();
  const [syncOpen, setSyncOpen] = useState(false);
  const items = variant === 'app' ? appNav : publicNav;
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg-subtle/90 text-fg backdrop-blur-md print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link to={variant === 'app' ? '/app' : '/'} className="mr-auto rounded-md">
          <Logo size="sm" />
        </Link>
        {variant === 'app' && (
          <div className="flex flex-wrap items-center gap-2">
            <WorldSwitcher chipClass={chipClass} />
            <SyncStatus
              chipClass={chipClass}
              open={syncOpen}
              onToggle={() => {
                setSyncOpen((v) => !v);
              }}
            />
            <WalletChip chipClass={chipClass} />
          </div>
        )}
        <ThemeControl />
      </div>
      <nav
        aria-label={variant === 'app' ? 'Application' : 'Account'}
        className="border-t border-border"
      >
        <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2">
          {items.map((item) => (
            <li key={item.to} className="shrink-0">
              <Link
                to={item.to}
                className={linkClass}
                aria-current={pathname === item.to ? 'page' : undefined}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {variant === 'app' && (
        <div className="mx-auto flex max-w-6xl justify-end px-4 pb-3">
          <LogoutControls />
        </div>
      )}
      {variant === 'app' && (
        <div className="bg-bg-subtle text-fg">
          <SessionBanner />
          <SyncDetails open={syncOpen} />
          <DeletedInCloudNotice />
          <SyncConflicts />
          <OperationIssues />
          <IntegrityNotice />
          <CloudNotices />
        </div>
      )}
    </header>
  );
}
