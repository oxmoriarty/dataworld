# UI assets: fonts, theme, logo and icons

Spec: `.kiro/specs/data-world/ui-redesign/` (requirements UI-1, UI-2, UI-9; design 2, 3, 10).

## Fonts (UI-2)

- **Families.** Geist (interface) and Geist Mono (hashes, ids, code, numbers), SIL Open Font
  License 1.1. The licence texts ship next to the files: `public/fonts/OFL-Geist.txt` and
  `public/fonts/OFL-GeistMono.txt`.
- **Source.** The two Latin variable-weight woff2 files are **vendored** (copied, not installed)
  from the npm packages `@fontsource-variable/geist@5.3.0` and
  `@fontsource-variable/geist-mono@5.3.0` (`files/geist-latin-wght-normal.woff2` and
  `files/geist-mono-latin-wght-normal.woff2`). Vendoring means no new dependency and no change to
  `package.json`. To update, download the new package version, copy the same two files and the
  `LICENSE` files, and rerun `npm run build` and `npm run check:chunks`.
- **Delivery.** `src/index.css` declares the faces with `font-display: swap` and the Latin
  `unicode-range`. `index.html` preloads the interface face only. Both files are served from
  `/fonts/` on the same origin, so the CSP (`font-src 'self'`) is unchanged.
- **Fallback.** `Geist Fallback` (Arial) and `Geist Mono Fallback` (Courier New) adjust a local
  font to Geist's width and vertical metrics (`size-adjust`, `ascent-override`, `descent-override`,
  values from `@capsizecss/metrics`), so the swap moves the layout very little.
- **Precache.** The two files (52,528 bytes) are in the service worker precache so the public
  pages render with them offline. The budget is 150,000 bytes (UI-2 AC2). `vite.config.ts` fails
  the build above it, and `npm run check:chunks` checks the finished `dist/` (budget code in
  `scripts/lib/budgets.ts`).

## Theme (UI-1 AC3)

- `<html data-theme="dark|light">` switches the colour tokens in `src/index.css`.
- The choice (`dark`, `light`, `system`) is stored in `localStorage` under `dw-theme`, on this device
  only. It is not tied to the account and is not cleared by sign-out or "Clear local data". The
  privacy notice says so (`device-theme`).
- `initTheme()` (`src/app/theme/theme.ts`) runs at the top of both entry modules (`src/main.tsx`,
  `src/testing/e2e/main.tsx`) before React mounts. No inline script is needed, so the CSP is
  unchanged. `index.html` ships `data-theme="dark"` and the stylesheet paints the matching
  background, so the first frame is dark; a light-theme visitor may see that one frame on a cold load
  (accepted in design 3).
- With no stored value the theme is Dark. System follows `prefers-color-scheme` live, and a change in
  another tab is picked up through the `storage` event.
- The control (`src/app/theme/ThemeControl.tsx`) is one radio group in the header, which every page
  (public and signed in) shows.
