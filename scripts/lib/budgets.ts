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
