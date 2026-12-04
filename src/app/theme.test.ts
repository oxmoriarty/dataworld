import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Contrast of every colour pair used in either theme (ui-redesign design 2.1, UI-1 AC2). The
 * values are read from `src/index.css`: the dark theme from `@theme static`, the light theme from
 * the `html[data-theme='light']` override. A pair that fails is fixed in the stylesheet.
 */
const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

type Theme = 'dark' | 'light';

function block(open: RegExp): string {
  const match = open.exec(css);
  if (!match) throw new Error(`Block not found: ${String(open)}`);
  let depth = 0;
  for (let i = match.index + match[0].length - 1; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(match.index + match[0].length, i);
    }
  }
  throw new Error('Unbalanced block');
}

function declarations(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of text.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)) {
    if (m[1] && m[2]) out.set(m[1], m[2].trim());
  }
  return out;
}

const darkVars = declarations(block(/@theme static\s*\{/));
// The first `html[data-theme='light']` block holds the colour roles.
const lightVars = new Map([...darkVars, ...declarations(block(/html\[data-theme='light'\]\s*\{/))]);

type Rgba = readonly [number, number, number, number];

function rgba(hex: string): Rgba {
  if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) throw new Error(`Not a hex colour: ${hex}`);
  const n = (i: number): number => parseInt(hex.slice(i, i + 2), 16);
  return [n(1), n(3), n(5), hex.length === 9 ? n(7) / 255 : 1];
}

function value(theme: Theme, name: string): string {
  const vars = theme === 'dark' ? darkVars : lightVars;
  let v = vars.get(`--color-${name}`);
  if (v === undefined) throw new Error(`Missing token ${name} (${theme})`);
  for (let hops = 0; hops < 5; hops += 1) {
    const ref = /^var\((--[a-z0-9-]+)\)$/.exec(v);
    if (!ref?.[1]) break;
    const next = vars.get(ref[1]);
    if (next === undefined) throw new Error(`Missing ${ref[1]}`);
    v = next;
  }
  return v;
}

/** Composites `top` (with its own alpha, times `extra`) over an opaque `under` colour. */
function over(top: Rgba, under: Rgba, extra = 1): Rgba {
  const a = top[3] * extra;
  return [
    Math.round(top[0] * a + under[0] * (1 - a)),
    Math.round(top[1] * a + under[1] * (1 - a)),
    Math.round(top[2] * a + under[2] * (1 - a)),
    1,
  ];
}

function luminance(c: Rgba): number {
  const [r, g, b] = [0, 1, 2].map((i) => {
    const s = (c[i] ?? 0) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const solid = (theme: Theme, name: string): Rgba => {
  const c = rgba(value(theme, name));
  if (c[3] !== 1) throw new Error(`${name} is not opaque`);
  return c;
};

const THEMES: readonly Theme[] = ['dark', 'light'];
const SURFACES = ['bg', 'bg-subtle', 'panel', 'panel-raised'] as const;

describe('brand colours (design 2.1)', () => {
  it('maps the four brand colours and the two derived shades exactly', () => {
    expect(value('dark', 'midnight')).toBe('#122c4f');
    expect(value('dark', 'pearl')).toBe('#fbf9e4');
    expect(value('dark', 'noir')).toBe('#000000');
    expect(value('dark', 'ocean')).toBe('#5b88b2');
    expect(value('dark', 'ocean-deep')).toBe('#36608a');
    expect(value('dark', 'ocean-light')).toBe('#8db1d6');
  });

  it('uses the brand colours in the roles the design lists', () => {
    expect(value('dark', 'bg')).toBe('#000000');
    expect(value('light', 'bg')).toBe('#fbf9e4');
    expect(value('dark', 'panel-raised')).toBe('#122c4f');
    expect(value('light', 'fg')).toBe('#122c4f');
    expect(value('dark', 'fg')).toBe('#fbf9e4');
    expect(value('dark', 'accent')).toBe('#5b88b2');
    expect(value('light', 'accent')).toBe('#122c4f');
    expect(value('dark', 'accent-fg')).toBe('#000000');
    expect(value('light', 'accent-fg')).toBe('#fbf9e4');
    expect(value('dark', 'border-strong')).toBe('#5b88b2');
    expect(value('light', 'border-strong')).toBe('#5b88b2');
    expect(value('dark', 'link')).toBe('#8db1d6');
    expect(value('light', 'link')).toBe('#36608a');
    expect(value('dark', 'accent-hover')).toBe('#8db1d6');
    expect(value('light', 'accent-hover')).toBe('#1b3d68');
    expect(value('dark', 'bg-subtle')).toBe('#0a1628');
    expect(value('light', 'bg-subtle')).toBe('#f3f0d6');
    expect(value('dark', 'panel')).toBe('#0d1f38');
    expect(value('light', 'panel')).toBe('#fffef5');
    expect(value('dark', 'fg-muted')).toBe('#b8bfc9');
    expect(value('light', 'fg-muted')).toBe('#4a5a70');
  });

  it('keeps the Explorer canvas dark in both themes (UI-1 AC4)', () => {
    expect(value('dark', 'canvas')).toBe('#0a1628');
    expect(value('light', 'canvas')).toBe('#0a1628');
  });

  it('reproduces the brand pair ratios of design 2.1', () => {
    const pairs: [string, string, number][] = [
      ['midnight', 'pearl', 13.19],
      ['pearl', 'noir', 19.77],
      ['pearl', 'midnight', 13.19],
      ['ocean', 'noir', 5.61],
      ['ocean', 'midnight', 3.74],
      ['ocean', 'pearl', 3.52],
      ['ocean-deep', 'pearl', 6.18],
      ['ocean-light', 'midnight', 6.27],
      ['noir', 'ocean', 5.61],
    ];
    for (const [a, b, expected] of pairs) {
      expect(contrast(solid('dark', a), solid('dark', b))).toBeCloseTo(expected, 1);
    }
  });
});

describe.each(THEMES)('%s theme contrast (WCAG 2.2 AA)', (theme) => {
  const text = (fg: string, bg: string, min: number): void => {
    expect(contrast(solid(theme, fg), solid(theme, bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(
      min,
    );
  };

  it.each(SURFACES)('body, muted and link text on %s are at least 4.5:1', (surface) => {
    text('fg', surface, 4.5);
    text('fg-muted', surface, 4.5);
    text('link', surface, 4.5);
  });

  it.each(SURFACES)('status text on %s is at least 4.5:1', (surface) => {
    for (const status of ['success', 'warning', 'danger', 'info']) text(status, surface, 4.5);
  });

  it.each(['accent', 'accent-hover'])('the primary button label is 4.5:1 on %s', (bg) => {
    text('accent-fg', bg, 4.5);
  });

  it.each(['btn', 'btn-hover'])('the landing button label is 4.5:1 on %s', (bg) => {
    text('btn-fg', bg, 4.5);
  });

  it('the landing speech bubble (Pearl on Ocean Deep) is at least 4.5:1', () => {
    expect(contrast(solid(theme, 'pearl'), solid(theme, 'ocean-deep'))).toBeGreaterThanOrEqual(4.5);
  });

  it('text on the landing cards is readable on the card and inset colours', () => {
    for (const surface of ['panel', 'panel-raised']) {
      text('fg', surface, 4.5);
      text('fg-muted', surface, 4.5);
      text('link', surface, 4.5);
    }
  });

  it.each(['bg', 'panel'])('selected rows (accent-soft over %s) keep text readable', (under) => {
    const soft = over(rgba(value(theme, 'accent-soft')), solid(theme, under));
    expect(contrast(solid(theme, 'fg'), soft), 'fg').toBeGreaterThanOrEqual(4.5);
    expect(contrast(solid(theme, 'fg-muted'), soft), 'fg-muted').toBeGreaterThanOrEqual(4.5);
    expect(contrast(solid(theme, 'link'), soft), 'link').toBeGreaterThanOrEqual(4.5);
  });

  it.each(SURFACES)('status text on its own 15% tint over %s is at least 4.5:1', (surface) => {
    for (const status of ['success', 'warning', 'danger', 'info']) {
      const tint = over(solid(theme, status), solid(theme, surface), 0.15);
      expect(contrast(solid(theme, status), tint), status).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(SURFACES)('input and control borders on %s are at least 3:1', (surface) => {
    text('border-strong', surface, 3);
  });

  it.each([...SURFACES, 'canvas'])('the focus ring on %s is at least 3:1', (surface) => {
    text('focus', surface, 3);
  });

  it('text on the Explorer canvas, state rings and node stripes are readable', () => {
    text('canvas-fg', 'canvas', 4.5);
    text('canvas-link', 'canvas', 4.5);
    for (const state of ['state-disrupted', 'state-affected', 'state-alternative']) {
      text(state, 'canvas', 3);
    }
    for (let i = 1; i <= 8; i += 1) text(`node-type-${String(i)}`, 'canvas', 3);
  });

  it('node card text on the light node tint is at least 4.5:1', () => {
    expect(contrast(solid(theme, 'node-fg'), [248, 250, 252, 1])).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps borders translucent so they sit on any surface', () => {
    expect(rgba(value(theme, 'border'))[3]).toBeLessThan(0.2);
  });
});

describe('landing button colours', () => {
  it('uses Ocean Light with a Midnight label, and a slightly darker hover, in both themes', () => {
    for (const theme of THEMES) {
      expect(value(theme, 'btn')).toBe('#8db1d6');
      expect(value(theme, 'btn-fg')).toBe('#122c4f');
      expect(value(theme, 'btn-hover')).toBe('#78a0cb');
      expect(luminance(solid(theme, 'btn-hover'))).toBeLessThan(luminance(solid(theme, 'btn')));
    }
  });
});

describe('legacy names', () => {
  it.each(THEMES)('surface and surface-subtle follow bg and bg-subtle (%s)', (theme) => {
    expect(value(theme, 'surface')).toBe(value(theme, 'bg'));
    expect(value(theme, 'surface-subtle')).toBe(value(theme, 'bg-subtle'));
  });
});

describe('motion and reduced motion', () => {
  it('defines the motion tokens of design 2.4', () => {
    expect(darkVars.get('--duration-fast')).toBe('120ms');
    expect(darkVars.get('--duration-base')).toBe('200ms');
    expect(darkVars.get('--duration-slow')).toBe('320ms');
    expect(darkVars.get('--duration-reveal')).toBe('600ms');
    expect(darkVars.get('--ease-out')).toBe('cubic-bezier(0.16, 1, 0.3, 1)');
    expect(darkVars.get('--ease-in-out')).toBe('cubic-bezier(0.65, 0, 0.35, 1)');
  });

  it('has a global reduced-motion rule that ends animations and transitions at once', () => {
    const rule = block(/@media \(prefers-reduced-motion: reduce\)\s*\{/);
    expect(rule).toMatch(/animation-duration:\s*1ms/);
    expect(rule).toMatch(/transition-duration:\s*1ms/);
    expect(rule).toMatch(/\.dw-fade/);
  });
});
