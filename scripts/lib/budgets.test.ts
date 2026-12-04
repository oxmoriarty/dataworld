import { describe, expect, it } from 'vitest';
import {
  checkFontBudget,
  checkLandingBudget,
  LANDING_CHUNK_BUDGET_GZIP_BYTES,
  measureLandingChunk,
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

describe('landing chunk budget', () => {
  const chunk = (fileName: string, imports: string[] = [], extra = {}) => ({
    fileName,
    isEntry: false,
    facadeModuleId: null as string | null,
    imports,
    ...extra,
  });
  const graph = [
    chunk('assets/index.js', ['assets/react.js'], { isEntry: true }),
    chunk('assets/react.js'),
    chunk('assets/ui-shared.js'),
    chunk('assets/Landing.js', ['assets/react.js', 'assets/ui-shared.js'], {
      facadeModuleId: '/repo/src/app/public/Landing.tsx',
    }),
    chunk('assets/Login.js', ['assets/ui-shared.js'], {
      facadeModuleId: '/repo/src/app/public/Login.tsx',
    }),
  ];

  it('counts the landing chunk and the public-only chunks it imports, not the entry closure', () => {
    const sizes: Record<string, number> = {
      'assets/Landing.js': 9000,
      'assets/ui-shared.js': 3000,
      'assets/react.js': 99999,
    };
    const m = measureLandingChunk(graph, (f) => sizes[f] ?? 0);
    expect(m?.files).toEqual(['assets/Landing.js', 'assets/ui-shared.js']);
    expect(m?.gzipBytes).toBe(12_000);
    expect(checkLandingBudget(m)).toEqual([]);
  });

  it('fails over 25 kB gzip and when the chunk is missing', () => {
    const m = measureLandingChunk(graph, () => LANDING_CHUNK_BUDGET_GZIP_BYTES);
    expect(checkLandingBudget(m)).toHaveLength(1);
    expect(checkLandingBudget(measureLandingChunk([], () => 0))).toHaveLength(1);
  });
});
