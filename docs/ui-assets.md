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

## Logo and icons (UI-9)

- **One mark file:** `public/brand/logo.svg` (placeholder: three linked nodes in a rounded square, in
  Midnight, Ocean and Pearl Perfect). `src/app/ui/Logo.tsx` shows it with the word mark "Data World"
  as text in the interface font. The header and the public pages use the component.
- **Replacing the logo** (U6.4): replace `public/brand/logo.svg`, run `npm run brand:icons`, commit the
  changed files. The script (`scripts/brand-icons.ts`) copies the SVG to `public/favicon.svg` and
  renders `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png` (180 px) and
  `icon-maskable-512.png` with the Chromium that Playwright already installs. No new dependency, and
  the build never runs it.
- `index.html` links the SVG favicon, the 192 px icon and the touch icon. There is no web app
  manifest in the project (`manifest: false` in `vite.config.ts`), so the 512 px and maskable icons
  are ready for one but not referenced yet. `scripts/brand.repo.test.ts` checks that the files exist
  with the right sizes and that the favicon matches the logo.
- The logo file is in the service worker precache (about 0.8 kB) so the pages show it offline.

## Primitives and rules (UI-3, UI-1 AC1)

- `src/app/ui/` holds the shared components: Button, IconButton, Field with Input, Textarea and
  Select, Checkbox, Radio, Switch, Card, Panel, Tabs, Badge, StatusChip, Tooltip, Popover, Menu,
  Dialog, Drawer, Toast (`ToastProvider`, `useToast`), Table, EmptyState, Skeleton, Progress, Kbd,
  Divider, and the Logo. The command palette arrives in U6.1. Import them from `src/app/ui`.
- A button with `disabledReason` is disabled and shows the reason as visible text linked by
  `aria-describedby` (R-16.4). A tooltip is only ever a hint.
- Dialog and Drawer use the native `<dialog>` (focus trap, Escape, focus return). They animate on
  the way in; closing is immediate. Popover and Menu are state-driven with focus management rather
  than the native `popover` attribute, which keeps one behaviour in every browser and in tests.
- **Boundary rule** `ui-imports-app-code` (`scripts/lib/boundaries.ts`): `src/app/ui` may not reach
  `src/state`, `src/services`, `src/adapters`, `src/app/protected`, `src/app/auth`, `src/app/shell` or
  `src/testing`, directly or through another file.
- **Colour rule** (`scripts/ui-colours.repo.test.ts`): no hex, rgb, hsl or oklch value, colour name or
  Tailwind palette class in `src/app/ui/` and `src/app/public/` (test files excluded). Scope: only
  those two folders. The shell and the protected views still hold raw colours (the Explorer node
  tints and edge strokes), so they are outside the rule until they are migrated in U3 and U4; add a
  folder to `SCOPE` in that test when its migration is done.
