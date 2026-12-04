import { expect, test } from '@playwright/test';
import { E2E_DIST, copyBuild, startSite, type TestSite } from './support/server';

let site: TestSite;

test.beforeAll(async () => {
  site = await startSite(copyBuild(E2E_DIST));
});

test.afterAll(async () => {
  await site.close();
});

/**
 * The theme control hides its real radio inputs, so the global :focus-visible outline on the input
 * would be invisible. The visible label must carry the focus ring instead (R-1.5 AC1). jsdom and
 * axe cannot see this, so it is checked in a real browser.
 */
test('the theme control shows a visible focus ring when reached by keyboard', async ({ page }) => {
  await page.goto(`${site.origin}/login`);
  const checked = page.locator('fieldset:has(legend:text("Theme")) input:checked').first();
  await checked.focus();
  await page.keyboard.press('ArrowRight');
  const focused = page.locator('fieldset:has(legend:text("Theme")) input:focus');
  await expect(focused).toHaveCount(1);
  const outline = await focused.evaluate((input) => {
    const style = getComputedStyle(input.closest('label') as HTMLElement);
    return { width: parseFloat(style.outlineWidth), style: style.outlineStyle };
  });
  expect(outline.style).not.toBe('none');
  expect(outline.width).toBeGreaterThanOrEqual(2);
});
