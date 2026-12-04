/**
 * Saves screenshots for the owner review of the redesign (ui-redesign U2.3, design 11). Not part
 * of the test run and not a pixel comparison. Usage: `npm run build:e2e && npm run ui:screenshots`.
 *
 * It serves `dist-e2e/`, opens the landing page and the log in page signed out, and writes PNG
 * files for each theme (dark, light) at 1440x900 and 768x1024, plus one landing frame taken
 * while the preview animation is mid-way. Output goes to `DW_SCREENSHOT_DIR`, by default
 * `../.kiro/artifacts/ui-review/` next to the repository. The files are not committed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { E2E_DIST, copyBuild, startSite } from '../e2e/support/server.ts';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.resolve(
  process.env.DW_SCREENSHOT_DIR ?? path.join(root, '../.kiro/artifacts/ui-review'),
);
const THEMES = ['dark', 'light'] as const;
const SIZES = [
  { name: '1440', width: 1440, height: 900 },
  { name: '768', width: 768, height: 1024 },
] as const;
const PAGES = [
  { name: 'landing', path: '/', fullPage: true },
  { name: 'login', path: '/login', fullPage: false },
] as const;

async function open(page: Page, origin: string, route: string, theme: string): Promise<void> {
  await page.addInitScript((value) => {
    window.localStorage.setItem('dw-theme', value);
  }, theme);
  await page.goto(`${origin}${route}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/** Scrolls through the page so every scroll-reveal section has faded in, then returns to the top. */
async function revealAll(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 300) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(900);
}

fs.mkdirSync(outDir, { recursive: true });
const site = await startSite(copyBuild(E2E_DIST));
const browser = await chromium.launch({
  args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost'],
});
const written: string[] = [];
try {
  for (const theme of THEMES) {
    for (const size of SIZES) {
      for (const view of PAGES) {
        const context = await browser.newContext({
          viewport: { width: size.width, height: size.height },
          serviceWorkers: 'block',
        });
        const page = await context.newPage();
        await open(page, site.origin, view.path, theme);
        if (view.name === 'landing') await revealAll(page);
        const file = path.join(outDir, `${view.name}-${theme}-${size.name}.png`);
        await page.screenshot({ path: file, fullPage: view.fullPage });
        written.push(file);
        await context.close();
      }
    }
    // One frame with the disruption spreading (phase 2 of the preview loop), above the fold.
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    await open(page, site.origin, '/', theme);
    await page
      .locator('[data-testid="graph-preview"][data-phase="2"]')
      .waitFor({ timeout: 10_000 });
    await page.waitForTimeout(700);
    const file = path.join(outDir, `landing-${theme}-1440-mid-animation.png`);
    await page.screenshot({ path: file });
    written.push(file);
    await context.close();
  }
} finally {
  await browser.close();
  await site.close();
}
for (const file of written) console.log(file);
