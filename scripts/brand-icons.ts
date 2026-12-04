/**
 * Regenerates the favicon and the app icons from the logo (ui-redesign design 10, UI-9 AC2).
 * Usage: `npm run brand:icons` after replacing `public/brand/logo.svg`.
 *
 * It writes `public/favicon.svg` (a copy of the logo) and four PNG files under `public/icons/`,
 * rendered with the Chromium that Playwright already provides, so no extra dependency is needed.
 * Run it by hand and commit the output; the build never runs it.
 *
 * - `icon-192.png` and `icon-512.png`: the mark on a transparent background.
 * - `apple-touch-icon.png` (180 px) and `icon-maskable-512.png`: the mark on a Midnight square, as
 *   iOS and Android masks need an opaque, full-bleed image with the mark inside the safe zone.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '..');
const logoPath = path.join(root, 'public/brand/logo.svg');
const MIDNIGHT = '#122C4F';

interface IconSpec {
  readonly file: string;
  readonly size: number;
  /** Share of the image the mark covers, centred. */
  readonly scale: number;
  readonly background: string | null;
}

const ICONS: readonly IconSpec[] = [
  { file: 'icons/icon-192.png', size: 192, scale: 1, background: null },
  { file: 'icons/icon-512.png', size: 512, scale: 1, background: null },
  { file: 'icons/apple-touch-icon.png', size: 180, scale: 0.8, background: MIDNIGHT },
  { file: 'icons/icon-maskable-512.png', size: 512, scale: 0.62, background: MIDNIGHT },
];

const logo = fs.readFileSync(logoPath, 'utf8');
fs.writeFileSync(path.join(root, 'public/favicon.svg'), logo);

const browser = await chromium.launch();
try {
  const dataUrl = `data:image/svg+xml;base64,${Buffer.from(logo).toString('base64')}`;
  for (const icon of ICONS) {
    const page = await browser.newPage({ viewport: { width: icon.size, height: icon.size } });
    const mark = Math.round(icon.size * icon.scale);
    await page.setContent(
      `<!doctype html><body style="margin:0;display:grid;place-items:center;width:${String(icon.size)}px;height:${String(icon.size)}px;background:${icon.background ?? 'transparent'}">` +
        `<img src="${dataUrl}" width="${String(mark)}" height="${String(mark)}" style="display:block"></body>`,
    );
    await page.waitForFunction(() => document.images[0]?.complete === true);
    const png = await page.screenshot({ omitBackground: icon.background === null, type: 'png' });
    fs.mkdirSync(path.dirname(path.join(root, 'public', icon.file)), { recursive: true });
    fs.writeFileSync(path.join(root, 'public', icon.file), png);
    await page.close();
    console.log(`wrote public/${icon.file} (${String(icon.size)} px)`);
  }
  console.log('wrote public/favicon.svg');
} finally {
  await browser.close();
}
