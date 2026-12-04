import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { E2E_DIST, copyBuild, startSite, type TestSite } from './support/server';

/**
 * Responsive checks (P14.1). Each protected view is opened at 768 px and 1280 px with the sample
 * world loaded. The main region must not scroll horizontally, the page heading and the view's
 * primary action must be visible, and axe must report no violation.
 */
test.use({ serviceWorkers: 'block' });

let site: TestSite;
test.beforeEach(async () => {
  site = await startSite(copyBuild(E2E_DIST));
});
test.afterEach(async () => {
  await site.close();
});

const VIEWPORTS = [
  { width: 768, height: 900 },
  { width: 1280, height: 900 },
] as const;

interface ViewCase {
  readonly name: string;
  readonly path: string;
  readonly heading: string;
  /** The control or region a user needs first on this view. */
  readonly primary: (page: Page) => Locator;
}

const VIEWS: readonly ViewCase[] = [
  {
    name: 'Dashboard',
    path: '/app',
    heading: 'Dashboard',
    primary: (p) => p.getByTestId('selected-world'),
  },
  {
    name: 'Explorer',
    path: '/app/explorer',
    heading: 'Explorer',
    primary: (p) => p.getByTestId('explorer-canvas'),
  },
  {
    name: 'Import',
    path: '/app/import',
    heading: 'Import',
    primary: (p) => p.getByRole('button', { name: 'Load the sample again' }),
  },
  {
    name: 'Scenario Lab',
    path: '/app/scenarios',
    heading: 'Scenario Lab',
    primary: (p) => p.getByRole('button', { name: 'Run scenario' }),
  },
  {
    name: 'Reports',
    path: '/app/reports',
    heading: 'Reports',
    primary: (p) => p.getByTestId('no-scenario'),
  },
  {
    name: 'Provenance',
    path: '/app/provenance',
    heading: 'Provenance',
    primary: (p) => p.getByRole('button', { name: 'Create record' }),
  },
  {
    name: 'Verify',
    path: '/app/verify',
    heading: 'Verify',
    primary: (p) => p.getByRole('button', { name: 'Verification bundle file' }),
  },
  {
    name: 'Backup & Data',
    path: '/app/backup',
    heading: 'Backup & Data',
    primary: (p) => p.getByRole('button', { name: /Export/ }).first(),
  },
  {
    name: 'Account',
    path: '/app/account',
    heading: 'Account',
    primary: (p) => p.getByRole('button', { name: 'Sign out', exact: true }).first(),
  },
];

async function mainOverflow(page: Page): Promise<{ main: number; page: number }> {
  return page.evaluate(() => {
    const main = document.getElementById('main');
    return {
      main: main ? main.scrollWidth - main.clientWidth : -1,
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

async function axeViolations(page: Page): Promise<string[]> {
  if (!(await page.evaluate(() => 'axe' in window))) {
    const source = readFileSync(
      createRequire(import.meta.url).resolve('axe-core/axe.min.js'),
      'utf8',
    );
    await page.addScriptTag({ content: source });
  }
  return page.evaluate(async () => {
    const axe = (
      window as unknown as {
        axe: {
          run: () => Promise<{
            violations: { id: string; impact: string | null; nodes: { target: unknown }[] }[];
          }>;
        };
      }
    ).axe;
    const r = await axe.run();
    return r.violations.map(
      (v) => `${v.id} (${String(v.impact)}): ${JSON.stringify(v.nodes.map((n) => n.target))}`,
    );
  });
}

/**
 * Opens the app signed in, then moves to `path` without a reload. With `withWorld` the sample
 * world is loaded and selected first. Without it, the view shows its empty state.
 */
async function openView(page: Page, path: string, withWorld = true): Promise<void> {
  await page.addInitScript(() => {
    (window as unknown as Record<string, unknown>).__DW_E2E_INIT__ = { state: 'authenticated' };
  });
  await page.goto(`${site.origin}/app/import`);
  if (withWorld) {
    await page.getByRole('button', { name: /Load sample/ }).click();
    await expect(page.getByRole('button', { name: /World: .*Synthetic data/ })).toBeVisible();
  } else {
    await expect(page.getByRole('heading', { level: 1, name: 'Import' })).toBeVisible();
  }
  if (path !== '/app/import') {
    await page.evaluate((to) => {
      window.history.pushState(null, '', to);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
  }
}

for (const view of VIEWS) {
  for (const size of VIEWPORTS) {
    test(`${view.name} at ${String(size.width)} px`, async ({ page }) => {
      await page.setViewportSize(size);
      await openView(page, view.path);
      await expect(page.getByRole('heading', { level: 1, name: view.heading })).toBeVisible();
      await expect(view.primary(page)).toBeVisible();

      const overflow = await mainOverflow(page);
      expect(overflow.main, 'main region overflows horizontally').toBeLessThanOrEqual(0);
      expect(overflow.page, 'page overflows horizontally').toBeLessThanOrEqual(0);

      expect(await axeViolations(page)).toEqual([]);
    });
  }
}

for (const view of VIEWS) {
  for (const size of VIEWPORTS) {
    test(`${view.name} without a world at ${String(size.width)} px`, async ({ page }) => {
      await page.setViewportSize(size);
      await openView(page, view.path, false);
      await expect(page.getByRole('heading', { level: 1, name: view.heading })).toBeVisible();
      const overflow = await mainOverflow(page);
      expect(overflow.main, 'main region overflows horizontally').toBeLessThanOrEqual(0);
      expect(overflow.page, 'page overflows horizontally').toBeLessThanOrEqual(0);
      expect(await axeViolations(page)).toEqual([]);
    });
  }
}

/**
 * Public pages in both themes (ui-redesign UI-10 AC2, AC3). The log in page is opened signed out at
 * 768 px and 1280 px with the stored theme set before the page loads. The theme attribute must
 * match, nothing may scroll sideways, and axe (contrast included) must find nothing.
 */
const THEMES = ['dark', 'light'] as const;
const PUBLIC_VIEWS = [{ name: 'Log in', path: '/login', heading: 'Log in' }] as const;

for (const view of PUBLIC_VIEWS) {
  for (const theme of THEMES) {
    for (const size of VIEWPORTS) {
      test(`${view.name} at ${String(size.width)} px in the ${theme} theme`, async ({ page }) => {
        await page.setViewportSize(size);
        await page.addInitScript((value) => {
          window.localStorage.setItem('dw-theme', value);
        }, theme);
        await page.goto(`${site.origin}${view.path}`);
        await expect(page.getByRole('heading', { level: 1, name: view.heading })).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const overflow = await mainOverflow(page);
        expect(overflow.main, 'main region overflows horizontally').toBeLessThanOrEqual(0);
        expect(overflow.page, 'page overflows horizontally').toBeLessThanOrEqual(0);
        expect(await axeViolations(page)).toEqual([]);
      });
    }
  }
}

/**
 * The landing page is one screen. At 1440x900, 1280x720 and 768x1024 in both themes it must not
 * scroll in either direction, the headline and the centre call to action must be visible and
 * inside the viewport, the headline must stay readable, and axe (contrast included) must be clean.
 * Only the three links may take focus.
 */
const LANDING_SIZES = [
  { width: 1440, height: 900, minHeadline: 64 },
  { width: 1280, height: 720, minHeadline: 56 },
  { width: 768, height: 1024, minHeadline: 44 },
] as const;

for (const theme of THEMES) {
  for (const size of LANDING_SIZES) {
    test(`Landing at ${String(size.width)}x${String(size.height)} in the ${theme} theme`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.addInitScript((value) => {
        window.localStorage.setItem('dw-theme', value);
      }, theme);
      await page.goto(`${site.origin}/`);
      const h1 = page.getByRole('heading', { level: 1, name: 'Visualize, and interact with data' });
      await expect(h1).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const cta = page.getByRole('link', { name: 'Get started' }).last();
      await expect(cta).toBeVisible();
      const box = await cta.boundingBox();
      expect(box?.y ?? 0).toBeGreaterThan(0);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(size.height);

      const m = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        sh: document.documentElement.scrollHeight,
        bw: document.body.scrollWidth,
        bh: document.body.scrollHeight,
        iw: window.innerWidth,
        ih: window.innerHeight,
        lines: (() => {
          const h = document.querySelector('h1');
          if (!h) return 0;
          const range = document.createRange();
          range.selectNodeContents(h);
          return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
        })(),
        font: parseFloat(getComputedStyle(document.querySelector('h1') as Element).fontSize),
        header: document.querySelector('header, footer') !== null,
      }));
      expect(m.sw, 'horizontal scroll').toBeLessThanOrEqual(m.iw);
      expect(m.bw, 'horizontal scroll (body)').toBeLessThanOrEqual(m.iw);
      expect(m.sh, 'vertical scroll').toBeLessThanOrEqual(m.ih);
      expect(m.bh, 'vertical scroll (body)').toBeLessThanOrEqual(m.ih);
      expect(m.font).toBeGreaterThanOrEqual(size.minHeadline);
      expect(m.lines).toBe(2);
      expect(m.header).toBe(false);

      // Keyboard: exactly the three links take focus, each with a visible focus ring.
      const stops: string[] = [];
      for (let i = 0; i < 4; i += 1) {
        await page.keyboard.press('Tab');
        const stop = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return 'body';
          const s = getComputedStyle(el);
          return `${el.textContent.trim()} ${el.getAttribute('href') ?? ''} ${s.outlineStyle} ${s.outlineWidth}`;
        });
        stops.push(stop);
      }
      expect(stops).toEqual([
        'Log in /login solid 2px',
        'Get started /register solid 2px',
        'Get started /register solid 2px',
        'body',
      ]);
      expect(await axeViolations(page)).toEqual([]);
    });
  }
}
