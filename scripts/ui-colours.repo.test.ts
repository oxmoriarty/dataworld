import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * No raw colours in the redesigned UI code (ui-redesign UI-1 AC1): colours come from the tokens in
 * `src/index.css` (`bg-panel`, `text-fg-muted`, ...), never from a hex, rgb, hsl or oklch value,
 * a CSS colour name or a Tailwind palette class (`bg-slate-900`, `text-white`).
 *
 * Scope. The rule covers the code that is already on the new design system:
 *   - `src/app/ui/`      the primitives
 *   - `src/app/public/`  the public pages (landing, log in and the other public pages)
 * It does not yet cover the app shell or the protected views, which still hold raw colours in the
 * Explorer (node tints, edge strokes) and are migrated view by view in U3 and U4. When a view is
 * migrated, add its folder to `SCOPE`. Test files are not scanned.
 */
const root = path.resolve(import.meta.dirname, '..');
export const SCOPE: readonly string[] = ['src/app/ui', 'src/app/public'];

const RAW_COLOUR: readonly [string, RegExp][] = [
  ['hex colour', /#[0-9a-fA-F]{3,8}\b(?![\w-])/],
  ['colour function', /\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\(/],
  [
    'Tailwind palette class',
    /\b(?:bg|text|border|ring|outline|fill|stroke|from|to|via|divide|decoration|shadow|accent|caret)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/,
  ],
  [
    'CSS colour name in a style',
    /(?:color|background|fill|stroke|borderColor)\s*:\s*['"]?(?:white|black|red|blue|green|gray|grey|orange|yellow|purple)\b/i,
  ],
];

export function findRawColours(source: string): string[] {
  // An id reference such as `href="#main"` or `#section` is not a colour: it has no hex-only body
  // of 3, 4, 6 or 8 digits followed by a word boundary, except words made only of a-f and digits.
  // Only strings that look like colour literals are reported.
  const found: string[] = [];
  source.split('\n').forEach((line, i) => {
    for (const [name, pattern] of RAW_COLOUR) {
      for (const m of line.matchAll(new RegExp(pattern.source, 'g'))) {
        if (
          name === 'hex colour' &&
          !/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(m[0])
        )
          continue;
        found.push(`${String(i + 1)}: ${name} "${m[0]}"`);
      }
    }
  });
  return found;
}

function listSources(dir: string): string[] {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((e) => {
    const rel = path.posix.join(dir, e.name);
    if (e.isDirectory()) return listSources(rel);
    return /\.tsx?$/.test(e.name) && !/\.(?:test|spec)\.tsx?$/.test(e.name) ? [rel] : [];
  });
}

describe('no raw colours in code on the design system', () => {
  it('scans a real set of files', () => {
    expect(SCOPE.flatMap(listSources).length).toBeGreaterThan(20);
  });

  it('finds none in src/app/ui and src/app/public', () => {
    const problems = SCOPE.flatMap(listSources).flatMap((file) =>
      findRawColours(fs.readFileSync(path.join(root, file), 'utf8')).map((p) => `${file}:${p}`),
    );
    expect(problems).toEqual([]);
  });
});

describe('the detector', () => {
  it.each([
    ["className='bg-[#fff]'", 1],
    ["const c = '#1d4ed8';", 1],
    ['style={{ color: "red" }}', 1],
    ["fill='rgb(1 2 3)'", 1],
    ["className='text-white'", 1],
    ["className='bg-slate-900 text-red-500'", 2],
    ["className='bg-panel text-fg-muted border-border-strong'", 0],
    ["<a href='#main'>Skip</a>", 0],
    ["className='bg-accent/15 text-accent-fg fill-state-disrupted'", 0],
  ])('%s -> %i finding(s)', (source, count) => {
    expect(findRawColours(source)).toHaveLength(count);
  });
});
