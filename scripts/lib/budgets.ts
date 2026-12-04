/**
 * Size budgets for the UI redesign (ui-redesign requirements UI-2 AC2, UI-10 AC4).
 *
 * The self-hosted fonts that go into the service worker precache add at most
 * `FONT_PRECACHE_BUDGET_BYTES` (woff2, as served). The vite config applies the budget while it
 * builds the precache list, and `npm run check:chunks` checks it on the finished `dist/`.
 */

/** 150 kB, counted as 1,000 bytes so the limit is never read generously. */
export const FONT_PRECACHE_BUDGET_BYTES = 150_000;

/** Self-hosted font files live in `public/fonts/` and are copied to `fonts/` in the build. */
export function isFontUrl(url: string): boolean {
  return /^fonts\/[A-Za-z0-9._-]+\.woff2$/.test(url);
}

/** The logo mark is a small static file of the public shell, so the pages show it offline. */
export function isBrandUrl(url: string): boolean {
  return url === 'brand/logo.svg';
}

export interface SizedEntry {
  readonly url: string;
  readonly bytes: number;
}

export function fontPrecacheBytes(entries: readonly SizedEntry[]): number {
  return entries.filter((e) => isFontUrl(e.url)).reduce((sum, e) => sum + e.bytes, 0);
}

export function checkFontBudget(entries: readonly SizedEntry[]): string[] {
  const fonts = entries.filter((e) => isFontUrl(e.url));
  if (fonts.length === 0) return ['No font file is in the precache list.'];
  const total = fontPrecacheBytes(entries);
  return total > FONT_PRECACHE_BUDGET_BYTES
    ? [
        `Precached fonts add ${String(total)} bytes, over the ${String(FONT_PRECACHE_BUDGET_BYTES)} byte budget (UI-2 AC2).`,
      ]
    : [];
}

/** 25 kB gzip, counted as 1,000 bytes (design 6). Fonts are not chunks, so they are excluded. */
export const LANDING_CHUNK_BUDGET_GZIP_BYTES = 25_000;

const LANDING_FACADE = '/src/app/public/Landing.tsx';

interface GraphChunk {
  readonly fileName: string;
  readonly isEntry: boolean;
  readonly facadeModuleId: string | null;
  readonly imports: readonly string[];
}

export interface LandingMeasure {
  /** The landing chunk and the chunks only the public pages share with it, never the entry closure. */
  readonly files: readonly string[];
  readonly gzipBytes: number;
}

/**
 * Measures what the landing route adds on top of the entry: its own chunk plus every chunk it
 * imports statically that the entry does not already load (so primitives shared with other public
 * pages count against the landing page, which is the conservative reading).
 */
export function measureLandingChunk(
  chunks: readonly GraphChunk[],
  gzipSize: (fileName: string) => number,
): LandingMeasure | null {
  const byName = new Map(chunks.map((c) => [c.fileName, c]));
  const landing = chunks.find((c) =>
    (c.facadeModuleId ?? '').replaceAll('\\', '/').endsWith(LANDING_FACADE),
  );
  if (!landing) return null;
  const closure = (roots: readonly GraphChunk[]): Set<string> => {
    const seen = new Set<string>();
    const visit = (c: GraphChunk): void => {
      if (seen.has(c.fileName)) return;
      seen.add(c.fileName);
      for (const dep of c.imports) {
        const next = byName.get(dep);
        if (next) visit(next);
      }
    };
    roots.forEach(visit);
    return seen;
  };
  const inEntry = closure(chunks.filter((c) => c.isEntry));
  const files = [...closure([landing])].filter((f) => !inEntry.has(f)).sort();
  return { files, gzipBytes: files.reduce((sum, f) => sum + gzipSize(f), 0) };
}

export function checkLandingBudget(measure: LandingMeasure | null): string[] {
  if (!measure) return ['The landing chunk was not found in the chunk graph.'];
  return measure.gzipBytes > LANDING_CHUNK_BUDGET_GZIP_BYTES
    ? [
        `The landing chunk is ${String(measure.gzipBytes)} bytes gzip (${measure.files.join(', ')}), over the ${String(LANDING_CHUNK_BUDGET_GZIP_BYTES)} byte budget (design 6).`,
      ]
    : [];
}
