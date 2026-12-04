import { expect, test } from '@playwright/test';
import { E2E_DIST, copyBuild, startSite, type TestSite } from './support/server';

/**
 * Landing page motion (ui-redesign UI-8 AC2 to AC4). The animated graph preview runs and loops
 * for a visitor with no preference, and shows one still frame under reduced motion. Sections
 * stay readable either way.
 */
test.use({ serviceWorkers: 'block' });

let site: TestSite;
test.beforeEach(async () => {
  site = await startSite(copyBuild(E2E_DIST));
});
test.afterEach(async () => {
  await site.close();
});

const PREVIEW = '[data-testid="graph-preview"]';

test('the preview animates: the disruption starts, spreads and an alternative appears', async ({
  page,
}) => {
  await page.goto(`${site.origin}/`);
  const preview = page.locator(PREVIEW);
  await expect(preview).toHaveAttribute('data-running', 'true');
  await expect(preview).toHaveAttribute('data-phase', '1', { timeout: 3000 });
  await expect(preview).toHaveAttribute('data-phase', '2', { timeout: 3000 });
  await expect(preview).toHaveAttribute('data-phase', '3', { timeout: 4000 });
  await expect(preview.locator('circle[r="16"]')).toHaveCount(12);
  await expect(preview).toHaveAttribute('aria-hidden', 'true');
});

test('the preview pauses while the tab is hidden', async ({ page }) => {
  await page.goto(`${site.origin}/`);
  const preview = page.locator(PREVIEW);
  await expect(preview).toHaveAttribute('data-running', 'true');
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(preview).toHaveAttribute('data-running', 'false');
  const phase = await preview.getAttribute('data-phase');
  await page.waitForTimeout(1500);
  await expect(preview).toHaveAttribute('data-phase', phase ?? '');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows the final still frame and never advances', async ({ page }) => {
    await page.goto(`${site.origin}/`);
    const preview = page.locator(PREVIEW);
    await expect(preview).toHaveAttribute('data-phase', '3');
    await expect(preview).toHaveAttribute('data-running', 'false');
    await page.waitForTimeout(2000);
    await expect(preview).toHaveAttribute('data-phase', '3');
  });

  test('moves nothing: revealed sections have no offset, and content is readable', async ({
    page,
  }) => {
    await page.goto(`${site.origin}/`);
    await page
      .getByRole('heading', { level: 2, name: 'Provenance and trust' })
      .scrollIntoViewIfNeeded();
    const section = page.getByRole('region', { name: 'Provenance and trust' });
    await expect(section).toBeVisible();
    const wrapper = page.locator('[data-reveal]').nth(2);
    await expect(wrapper).toHaveAttribute('data-reveal', 'shown');
    const translate = await wrapper.evaluate((el) => getComputedStyle(el).translate);
    expect(['none', '0px', '0px 0px']).toContain(translate);
    const durations = await page.evaluate(() =>
      [...document.querySelectorAll('*')]
        .map((el) => getComputedStyle(el).animationDuration)
        .filter((d) => d !== '0s' && d !== '0.001s'),
    );
    expect(durations).toEqual([]);
  });
});
