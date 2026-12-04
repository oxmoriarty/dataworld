/**
 * Saves screenshots for the owner review of the redesign (ui-redesign U2.3, design 11). Not part
 * of the test run and not a pixel comparison. Usage: `npm run build:e2e && npm run ui:screenshots`.
 *
 * It serves `dist-e2e/`, opens the landing page and the log in page signed out, and writes PNG
 * files for each theme (dark, light) at 1440x900 and 768x1024, plus the landing page at the
 * 1024x678 reference size for a side by side comparison. The landing page is one screen that does
 * not scroll, so every shot is the viewport. Output goes to `DW_SCREENSHOT_DIR`, by default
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
/** The size of the owner's reference image, taken for the landing page only. */
const REFERENCE = { name: '1024x678', width: 1024, height: 678 } as const;
const PAGES = [
  { name: 'landing', path: '/' },
  { name: 'login', path: '/login' },
] as const;

async function open(page: Page, origin: string, route: string, theme: string): Promise<void> {
  await page.addInitScript((value) => {
    window.localStorage.setItem('dw-theme', value);
  }, theme);
  await page.goto(`${origin}${route}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.evaluate(() => document.fonts.ready);
}

fs.mkdirSync(outDir, { recursive: true });
const site = await startSite(copyBuild(E2E_DIST));
const browser = await chromium.launch({
  args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost'],
});
const written: string[] = [];
try {
  for (const theme of THEMES) {
    const shots = [
      ...SIZES.flatMap((size) => PAGES.map((view) => ({ view, size }))),
      { view: PAGES[0], size: REFERENCE },
    ];
    for (const { view, size } of shots) {
      const context = await browser.newContext({
        viewport: { width: size.width, height: size.height },
        serviceWorkers: 'block',
      });
      const page = await context.newPage();
      await open(page, site.origin, view.path, theme);
      const file = path.join(outDir, `${view.name}-${theme}-${size.name}.png`);
      await page.screenshot({ path: file });
      written.push(file);
      await context.close();
    }
  }
} finally {
  await browser.close();
  await site.close();
}
for (const file of written) console.log(file);
