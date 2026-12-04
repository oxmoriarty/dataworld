import { describe, expect, it } from 'vitest';
import {
  checkFontBudget,
  FONT_PRECACHE_BUDGET_BYTES,
  fontPrecacheBytes,
  isFontUrl,
} from './budgets.ts';

describe('font budget', () => {
  it('recognises self-hosted font files only', () => {
    expect(isFontUrl('fonts/geist-latin-wght-normal.woff2')).toBe(true);
    expect(isFontUrl('fonts/OFL-Geist.txt')).toBe(false);
    expect(isFontUrl('assets/geist.woff2')).toBe(false);
    expect(isFontUrl('https://example.com/fonts/a.woff2')).toBe(false);
  });

  it('sums only fonts', () => {
    const entries = [
      { url: 'fonts/a.woff2', bytes: 30_000 },
      { url: 'fonts/b.woff2', bytes: 20_000 },
      { url: 'assets/index.js', bytes: 500_000 },
    ];
    expect(fontPrecacheBytes(entries)).toBe(50_000);
    expect(checkFontBudget(entries)).toEqual([]);
  });

  it('fails above 150 kB and when no font is listed', () => {
    expect(
      checkFontBudget([{ url: 'fonts/a.woff2', bytes: FONT_PRECACHE_BUDGET_BYTES + 1 }]),
    ).toHaveLength(1);
    expect(checkFontBudget([{ url: 'assets/index.js', bytes: 10 }])).toHaveLength(1);
  });
});
