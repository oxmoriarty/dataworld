import { ChevronDown, Check, FlaskConical, LayoutDashboard, Network } from 'lucide-react';
import { LOGO_MARK_URL } from '../../ui/Logo';

/**
 * A static, decorative window at the bottom of the hero, cut off by the bottom of the screen. The
 * main area stays empty on purpose. It is hidden from assistive technology and holds no real
 * control (the "button" is a span), so nothing in it takes focus.
 */
const NAV = [
  { label: 'Dashboard', Icon: LayoutDashboard },
  { label: 'Explorer', Icon: Network },
  { label: 'Scenario Lab', Icon: FlaskConical },
] as const;

export function AppPreview() {
  return (
    <div
      aria-hidden="true"
      data-testid="app-preview"
      className="pointer-events-none absolute left-[16%] top-[85%] flex h-[60%] w-[68%] select-none overflow-hidden rounded-t-panel border border-b-0 border-border-strong/40 bg-panel text-[1.2em] shadow-overlay"
    >
      <div className="w-[14.2em] shrink-0 border-r border-border bg-bg-subtle px-[0.9em] py-[0.9em]">
        <div className="flex items-center gap-[0.6em] font-medium">
          <img src={LOGO_MARK_URL} alt="" width={16} height={16} className="size-[1.4em]" />
          Data World
        </div>
        <ul className="mt-[1.2em] space-y-[0.3em]">
          {NAV.map(({ label, Icon }, i) => (
            <li
              key={label}
              className={`flex items-center gap-[0.6em] rounded-control px-[0.6em] py-[0.5em] ${
                i === 0 ? 'bg-accent-soft font-medium text-fg' : 'text-fg-muted'
              }`}
            >
              <Icon size="1.2em" />
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-[0.8em] border-b border-border px-[1em] py-[0.7em]">
          <span className="inline-flex items-center gap-[0.4em] rounded-control bg-bg-subtle px-[0.8em] py-[0.35em] font-medium">
            Sample world
            <ChevronDown size="1.1em" />
          </span>
          <span className="ml-auto inline-flex items-center gap-[0.35em] rounded-full border border-border-strong/40 px-[0.7em] py-[0.25em] text-[0.9em] text-fg-muted">
            <Check size="1.1em" />
            Synced
          </span>
          <span className="rounded-full bg-btn px-[0.9em] py-[0.35em] text-[0.9em] font-medium text-btn-fg">
            Run scenario
          </span>
        </div>
        <div className="flex-1 bg-panel" />
      </div>
    </div>
  );
}
