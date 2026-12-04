import { expect, test, type Page } from '@playwright/test';
import { E2E_DIST, copyBuild, startSite, type TestSite } from './support/server';

/**
 * Landing page motion. The floating cards drift continuously around their own place with CSS
 * keyframes (composited transform only). The drift pauses while the tab is hidden and does not
 * exist under reduced motion. Nothing is linked to scroll: the page does not scroll.
 */
test.use({ serviceWorkers: 'block' });

let site: TestSite;
test.beforeEach(async () => {
  site = await startSite(copyBuild(E2E_DIST));
});
test.afterEach(async () => {
  await site.close();
});

const CARDS = '[data-card]';

interface CardMotion {
  name: string;
  animationName: string;
  playState: string;
  duration: string;
  delay: string;
  iterations: string;
  transform: string;
}

function readCards(page: Page): Promise<CardMotion[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('[data-card]')]
      .filter((el) => el.getBoundingClientRect().width > 0)
      .map((el) => {
        const s = getComputedStyle(el);
        return {
          name: el.getAttribute('data-card') ?? '',
          animationName: s.animationName,
          playState: s.animationPlayState,
          duration: s.animationDuration,
          delay: s.animationDelay,
          iterations: s.animationIterationCount,
          transform: s.transform,
        };
      }),
  );
}

test('every card drifts forever with its own duration of 6 to 11 s and its own delay', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${site.origin}/`);
  await expect(page.locator(CARDS)).toHaveCount(5);
  const cards = await readCards(page);
  expect(cards).toHaveLength(5);
  for (const c of cards) {
    expect(c.animationName, c.name).toBe('dw-drift');
    expect(c.playState, c.name).toBe('running');
    expect(c.iterations, c.name).toBe('infinite');
    const seconds = Number.parseFloat(c.duration);
    expect(seconds, c.name).toBeGreaterThanOrEqual(6);
    expect(seconds, c.name).toBeLessThanOrEqual(11);
  }
  expect(new Set(cards.map((c) => c.duration)).size).toBe(cards.length);
  expect(new Set(cards.map((c) => c.delay)).size).toBe(cards.length);

  // The transform changes over time, and by no more than a few pixels.
  const before = cards.map((c) => c.transform);
  await page.waitForTimeout(1500);
  const after = await readCards(page);
  const changed = after.filter((c, i) => c.transform !== before[i]);
  expect(changed.length).toBeGreaterThanOrEqual(4);
  for (const c of after) {
    const m = /matrix\(([^)]+)\)/.exec(c.transform);
    const [a, b, , , tx, ty] = (m?.[1] ?? '').split(',').map(Number);
    expect(Math.abs(tx ?? 99), `${c.name} x`).toBeLessThanOrEqual(9);
    expect(Math.abs(ty ?? 99), `${c.name} y`).toBeLessThanOrEqual(9);
    expect(Math.hypot(a ?? 0, b ?? 0)).toBeCloseTo(1, 3);
  }
});

test('the drift pauses while the tab is hidden and resumes when it is shown', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${site.origin}/`);
  const root = page.locator('[data-drift]');
  await expect(root).toHaveAttribute('data-drift', 'running');
  const setVisibility = (value: string) =>
    page.evaluate((v) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: v });
      document.dispatchEvent(new Event('visibilitychange'));
    }, value);

  await setVisibility('hidden');
  await expect(root).toHaveAttribute('data-drift', 'paused');
  const paused = await readCards(page);
  for (const c of paused) expect(c.playState, c.name).toBe('paused');
  await page.waitForTimeout(1200);
  const still = await readCards(page);
  expect(still.map((c) => c.transform)).toEqual(paused.map((c) => c.transform));

  await setVisibility('visible');
  await expect(root).toHaveAttribute('data-drift', 'running');
  for (const c of await readCards(page)) expect(c.playState, c.name).toBe('running');
});

test('the page has no scroll-linked motion and does not scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${site.origin}/`);
  await expect(page.locator('[data-reveal]')).toHaveCount(0);
  const metrics = await page.evaluate(() => ({
    sh: document.documentElement.scrollHeight,
    ih: window.innerHeight,
  }));
  expect(metrics.sh).toBeLessThanOrEqual(metrics.ih);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the cards stand still at their base rotation and nothing animates', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${site.origin}/`);
    await expect(page.locator(CARDS)).toHaveCount(5);
    const first = await readCards(page);
    for (const c of first) expect(c.animationName, c.name).toBe('none');
    await page.waitForTimeout(1500);
    const later = await readCards(page);
    expect(later.map((c) => c.transform)).toEqual(first.map((c) => c.transform));
    const animated = await page.evaluate(
      () => document.getAnimations().filter((a) => a instanceof CSSAnimation).length,
    );
    expect(animated).toBe(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});
