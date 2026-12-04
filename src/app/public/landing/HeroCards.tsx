import { Anchor, FileText, FlaskConical, GitBranch, Network } from 'lucide-react';

/**
 * The floating cards of the landing hero. All of them are decorative: hidden from assistive
 * technology, not focusable, and filled with made-up content. Each one sets its place, base
 * rotation (--r), drift distance (--dx, --dy), drift duration (--dur) and a negative delay
 * (--wait) through classes, so no inline style is needed (the CSP forbids style attributes).
 * Sizes are in em of the hero font size, which grows with the viewport width.
 */
const CARD =
  'dw-drift pointer-events-none absolute select-none rounded-panel border border-border-strong/40 bg-panel text-fg shadow-panel';

/** Network of 7 nodes and 8 edges. The red node is disrupted, two amber nodes are affected. */
const NODES = [
  { id: 'a', x: 14, y: 36, state: 'neutral' },
  { id: 'b', x: 38, y: 14, state: 'neutral' },
  { id: 'c', x: 38, y: 58, state: 'affected' },
  { id: 'd', x: 64, y: 36, state: 'disrupted' },
  { id: 'e', x: 88, y: 14, state: 'affected' },
  { id: 'f', x: 88, y: 58, state: 'neutral' },
  { id: 'g', x: 112, y: 36, state: 'neutral' },
] as const;
const EDGES: readonly (readonly [string, string])[] = [
  ['a', 'b'],
  ['a', 'c'],
  ['b', 'd'],
  ['c', 'd'],
  ['d', 'e'],
  ['d', 'f'],
  ['e', 'g'],
  ['f', 'g'],
];
const NODE_CLASS = {
  neutral: 'fill-panel-raised stroke-border-strong',
  affected: 'fill-state-affected stroke-fg',
  disrupted: 'fill-state-disrupted stroke-fg',
} as const;

function MiniNetwork() {
  const at = (id: string) => NODES.find((n) => n.id === id);
  return (
    <svg viewBox="0 0 126 72" className="block h-auto w-full" focusable="false">
      {EDGES.map(([from, to]) => {
        const a = at(from);
        const b = at(to);
        if (!a || !b) return null;
        return (
          <line
            key={`${from}${to}`}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            strokeWidth={1}
            className="stroke-border-strong"
          />
        );
      })}
      {NODES.map((n) => (
        <circle
          key={n.id}
          cx={n.x}
          cy={n.y}
          r={6}
          strokeWidth={1.4}
          className={NODE_CLASS[n.state]}
        />
      ))}
    </svg>
  );
}

export function HeroCards() {
  return (
    <div aria-hidden="true" data-testid="hero-cards">
      {/* 1. Impact report, top left. Hidden below 1024 px, where it would sit under the headline. */}
      <div
        data-card="impact"
        className={`${CARD} left-[8%] top-[21%] hidden w-[16%] p-[1em] [--wait:-3s] [--dur:9s] [--dx:6px] [--dy:5px] [--r:-6deg] lg:block`}
      >
        <div className="flex items-center gap-[0.5em] text-[1.1em] font-medium">
          <FileText size="1.3em" />
          Impact report
        </div>
        <div className="mt-[0.8em] rounded-control border border-border bg-panel-raised p-[0.9em]">
          <p className="text-[1.7em] font-semibold leading-[1.05] tracking-tight">
            3 sites affected.
          </p>
          <p className="mt-[0.7em] text-[0.9em] leading-snug text-fg-muted">
            Scenario: Quillmere Silicon Works offline
          </p>
        </div>
      </div>

      {/* 2. Notifications, top right. Hidden below 1024 px for the same reason. */}
      <div
        data-card="saved"
        className={`${CARD} left-[79%] top-[24%] hidden w-[17%] px-[1em] py-[0.7em] [--wait:-6s] [--dur:7s] [--dx:5px] [--dy:5px] [--r:5deg] lg:block`}
      >
        <div className="flex items-center gap-[0.6em] text-[1.1em] leading-tight">
          <FlaskConical size="1.2em" className="shrink-0 text-link" />
          Scenario saved: Port closure
        </div>
      </div>
      <div
        data-card="routes"
        className={`${CARD} left-[79%] top-[35%] hidden w-[17%] px-[1em] py-[0.7em] [--wait:-1s] [--dur:10s] [--dx:5px] [--dy:4px] [--r:5deg] lg:block`}
      >
        <div className="flex items-center gap-[0.6em] text-[1.1em] leading-tight">
          <GitBranch size="1.2em" className="shrink-0 text-link" />2 alternative routes found
        </div>
      </div>

      {/* 3. Speech bubble, left. */}
      <div
        data-card="anchored"
        className="dw-drift pointer-events-none absolute left-[8%] top-[57%] hidden w-[19%] select-none items-center gap-[0.6em] [--wait:-4s] [--dur:11s] [--dx:7px] [--dy:6px] [--r:-6deg] md:flex"
      >
        <span className="inline-flex size-[3.4em] shrink-0 items-center justify-center rounded-full border border-border-strong/40 bg-panel text-link shadow-panel">
          <Anchor size="1.6em" />
        </span>
        <span className="rounded-[1.4em] rounded-bl-[0.3em] bg-ocean-deep px-[1.1em] py-[0.8em] text-[1.2em] font-medium leading-snug text-pearl shadow-panel">
          Record anchored on Base Sepolia
        </span>
      </div>

      {/* 4. Disruption map, right. */}
      <div
        data-card="map"
        className={`${CARD} left-[75%] top-[55%] hidden w-[17%] p-[1em] [--wait:-8s] [--dur:8s] [--dx:6px] [--dy:7px] [--r:-8deg] md:block`}
      >
        <div className="flex items-center gap-[0.5em] text-[1.1em] font-medium">
          <Network size="1.3em" />
          Disruption map
        </div>
        <div className="mt-[0.8em] rounded-control border border-border bg-panel-raised p-[0.6em]">
          <MiniNetwork />
        </div>
      </div>
    </div>
  );
}
