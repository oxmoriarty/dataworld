import { GitBranch, PowerOff, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/**
 * The hero preview (design 6, UI-5 AC3): a synthetic supply network of 12 nodes and 16 edges drawn
 * with SVG. It uses no application data and makes no request. A loop of about 7 s: one site goes
 * offline (red ring and power-off icon), the effect travels along two links to two sites and on
 * to a third (amber dashed ring and alert icon), and one alternative route lights up (blue dots
 * and branch icon). The loop pauses while the preview is off screen or the tab is hidden, and
 * reduced motion shows the final frame. It is decorative: `aria-hidden`, with a text equivalent.
 */
const NODES: readonly (readonly [number, number])[] = [
  [50, 60],
  [50, 160],
  [50, 260],
  [170, 40],
  [170, 120],
  [170, 200],
  [170, 280],
  [300, 80],
  [300, 180],
  [300, 260],
  [420, 110],
  [420, 230],
];

const EDGES: readonly (readonly [number, number])[] = [
  [0, 3],
  [0, 4],
  [1, 4],
  [1, 5],
  [2, 5],
  [2, 6],
  [3, 7],
  [4, 7],
  [4, 8],
  [5, 8],
  [5, 9],
  [6, 9],
  [7, 10],
  [8, 10],
  [8, 11],
  [9, 11],
];

const DISRUPTED = 4;
/** Phase at which each affected node, and each highlighted edge, appears. */
const AFFECTED: ReadonlyMap<number, number> = new Map([
  [7, 2],
  [8, 2],
  [10, 3],
]);
const SPREAD_EDGES: ReadonlyMap<string, number> = new Map([
  ['4-7', 2],
  ['4-8', 2],
  ['7-10', 3],
]);
const ALTERNATIVE_NODES: ReadonlySet<number> = new Set([9, 11]);
const ALTERNATIVE_EDGES: ReadonlySet<string> = new Set(['5-9', '9-11']);
const ALTERNATIVE_PHASE = 3;

/** Phase 0 rests, 1 disrupts, 2 spreads, 3 shows the alternative and holds. Total 7 s. */
const PHASE_MS = [900, 800, 1400, 3900] as const;
const FINAL_PHASE = 3;

export const PREVIEW_DESCRIPTION =
  'An animated illustration of a supply network. One site goes offline, the disruption spreads to three connected sites, and an alternative route stays available. It uses made-up sample data.';

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () =>
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (): void => {
      setReduced(query.matches);
    };
    query.addEventListener('change', onChange);
    return () => {
      query.removeEventListener('change', onChange);
    };
  }, []);
  return reduced;
}

export function GraphPreview() {
  const frame = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState(0);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState !== 'hidden',
  );

  useEffect(() => {
    const el = frame.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      const last = entries[entries.length - 1];
      if (last) setOnScreen(last.isIntersecting);
    });
    io.observe(el);
    return () => {
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    const onChange = (): void => {
      setTabVisible(document.visibilityState !== 'hidden');
    };
    document.addEventListener('visibilitychange', onChange);
    return () => {
      document.removeEventListener('visibilitychange', onChange);
    };
  }, []);

  const running = !reduced && onScreen && tabVisible;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setPhase((p) => (p + 1) % PHASE_MS.length);
    }, PHASE_MS[phase]);
    return () => {
      clearTimeout(timer);
    };
  }, [running, phase]);

  const shown = reduced ? FINAL_PHASE : phase;
  return (
    <figure className="m-0">
      <div
        ref={frame}
        aria-hidden="true"
        data-testid="graph-preview"
        data-phase={shown}
        data-running={running}
        className="overflow-hidden rounded-dialog border border-border bg-canvas p-4 shadow-overlay"
      >
        <svg viewBox="0 0 470 320" className="block h-auto w-full" focusable="false">
          {EDGES.map(([a, b]) => {
            const key = `${String(a)}-${String(b)}`;
            const from = NODES[a];
            const to = NODES[b];
            if (!from || !to) return null;
            const spread = SPREAD_EDGES.get(key);
            const alternative = ALTERNATIVE_EDGES.has(key);
            const lit =
              spread !== undefined ? shown >= spread : alternative && shown >= ALTERNATIVE_PHASE;
            return (
              <g key={key}>
                <line
                  x1={from[0]}
                  y1={from[1]}
                  x2={to[0]}
                  y2={to[1]}
                  className="stroke-canvas-fg/20"
                  strokeWidth={1.5}
                />
                {spread !== undefined || alternative ? (
                  <line
                    x1={from[0]}
                    y1={from[1]}
                    x2={to[0]}
                    y2={to[1]}
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={lit ? 0 : 1}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    className={`transition-[stroke-dashoffset] duration-slow ease-in-out ${
                      alternative ? 'stroke-state-alternative' : 'stroke-state-affected'
                    }`}
                  />
                ) : null}
              </g>
            );
          })}
          {NODES.map(([x, y], i) => {
            const disrupted = i === DISRUPTED && shown >= 1;
            const affectedAt = AFFECTED.get(i);
            const affected = affectedAt !== undefined && shown >= affectedAt;
            const alternative = ALTERNATIVE_NODES.has(i) && shown >= ALTERNATIVE_PHASE;
            const ring = disrupted
              ? 'fill-state-disrupted/15 stroke-state-disrupted'
              : affected
                ? 'fill-state-affected/15 stroke-state-affected'
                : 'fill-canvas-fg/10 stroke-canvas-fg/40';
            return (
              <g key={`${String(x)}-${String(y)}`}>
                <circle
                  cx={x}
                  cy={y}
                  r={16}
                  strokeWidth={disrupted ? 3 : 2}
                  strokeDasharray={affected ? '5 4' : undefined}
                  className={`transition-[fill,stroke] duration-slow ${ring}`}
                />
                {disrupted ? (
                  <PowerOff x={x - 8} y={y - 8} size={16} className="text-state-disrupted" />
                ) : affected ? (
                  <TriangleAlert x={x - 8} y={y - 8} size={16} className="text-state-affected" />
                ) : (
                  <circle cx={x} cy={y} r={3} className="fill-canvas-fg/40" />
                )}
                {alternative ? (
                  <g>
                    <circle
                      cx={x + 13}
                      cy={y - 13}
                      r={8}
                      className="fill-canvas stroke-state-alternative"
                      strokeWidth={1.5}
                    />
                    <GitBranch x={x + 8} y={y - 18} size={10} className="text-state-alternative" />
                  </g>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="sr-only">{PREVIEW_DESCRIPTION}</figcaption>
    </figure>
  );
}
