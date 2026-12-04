# Data World UI and UX redesign: Design (Draft 1)

Status: DRAFT for owner review. Requirements: `requirements.md` in this folder.

## 1. Principles

1. **Calm surfaces, clear data.** Mostly neutral backgrounds with one accent, as Linear and Vercel
   do; information in panels with strong labels and tabular numbers, as Grafana does.
2. **Hierarchy through type and space, not boxes.** Fewer borders, more spacing, one level of
   elevation for panels and one for overlays.
3. **Status is always icon plus text** (main spec R-1.5 AC3). Colour supports, never carries.
4. **Motion explains change.** Things move to show where they came from or what changed, never for
   decoration alone, except the landing preview.
5. **Fast first.** No layout shift, no blocking animation, no heavy libraries in the entry bundle.

## 2. Tokens

Defined in `src/index.css` under Tailwind 4 `@theme`, with dark and light values switched by a
`data-theme` attribute on `<html>`. Component code uses token utility classes only.

### 2.1 Colour roles

Values marked **[brand]** come from the owner's colour-theme image (not yet received). Until then
the current blue accent (`#1d4ed8` light, `#93c5fd` on dark) is used.

| Role                         | Dark theme          | Light theme         | Use                                  |
| ---------------------------- | ------------------- | ------------------- | ------------------------------------ |
| `bg` (page)                  | near-black neutral  | white               | page background                      |
| `bg-subtle`                  | +1 step             | neutral 50          | sidebar, alternate rows              |
| `panel`                      | +2 steps            | white               | cards and panels                     |
| `panel-raised`               | +3 steps            | white + shadow      | popovers, dialogs, toasts            |
| `border`                     | neutral, low alpha  | neutral 200         | dividers, panel edges                |
| `border-strong`              | neutral, mid alpha  | neutral 300         | inputs, focusable edges (3:1)        |
| `fg`                         | neutral 50          | neutral 900         | body text                            |
| `fg-muted`                   | neutral 400         | neutral 600         | secondary text (4.5:1)               |
| `fg-subtle`                  | neutral 500         | neutral 500         | large captions only (3:1)            |
| `accent` **[brand]**         | brand primary, lit  | brand primary       | primary buttons, links, active nav   |
| `accent-hover` **[brand]**   | +1 step             | -1 step             | hover                                |
| `accent-soft` **[brand]**    | primary, low alpha  | primary 50          | selected rows, soft badges           |
| `accent-fg` **[brand]**      | text on accent      | text on accent      | button labels (4.5:1)                |
| `brand-2` **[brand]**        | secondary colour    | secondary colour    | gradients, illustrations, highlights |
| `focus` **[brand]**          | accent, lit         | accent              | focus ring (3:1 against both bgs)    |
| `success` / `warning` / `danger` / `info` | tuned for dark | tuned for light | status chips (always with icon) |
| `canvas` (Explorer)          | slate 950           | slate 950           | graph background (UI-1 AC4)          |
| `node-type-1..8`             | palette             | palette             | entity type stripes (R-4.7 AC1)      |
| `state-disrupted`            | red                 | red                 | disrupted ring (plus power-off icon) |
| `state-affected`             | amber               | amber               | affected dashed ring (plus alert)    |
| `state-alternative`          | blue or [brand]     | blue or [brand]     | alternative dot (plus git-branch)    |

Neutrals use one cool grey ramp (slate or zinc, chosen with the brand colours so the greys do not
clash). The contrast test (`src/app/theme.test.ts`, extended) checks every pair listed in the table
for both themes.

### 2.2 Type

- Families (owner picks in review): **Inter + JetBrains Mono** or **Geist + Geist Mono**. Self-hosted
  woff2 in `public/fonts/`, Latin subset, variable weight files, `font-display: swap`, preloaded
  for the interface face only.
- Scale (rem): display 3.0 / 2.25, h1 1.875, h2 1.5, h3 1.25, body 0.9375, small 0.8125,
  caption 0.75. Line heights 1.1 for display, 1.3 headings, 1.55 body. Letter spacing slightly
  negative on display and headings (Linear-style).
- Tabular figures (`font-variant-numeric: tabular-nums`) in tables, metrics and chips.

### 2.3 Space, radius, elevation

- Spacing on a 4 px grid; page gutters 24 px (768 px) to 32 px (1280 px and up).
- Radius: 6 px controls, 10 px panels, 14 px dialogs and the landing preview frame, full for chips.
- Elevation: none for panels in dark (border only), soft shadow in light; one overlay shadow for
  popovers, dialogs and toasts. A faint top highlight on dark panels (1 px inner border) gives the
  Linear "lit edge" look.

### 2.4 Motion tokens

| Token             | Value                          | Use                              |
| ----------------- | ------------------------------ | -------------------------------- |
| `duration-fast`   | 120 ms                         | hover, press, colour changes     |
| `duration-base`   | 200 ms                         | menus, tooltips, tab indicator   |
| `duration-slow`   | 320 ms                         | dialogs, drawers, view fades     |
| `duration-reveal` | 600 ms                         | landing section reveal           |
| `ease-out`        | cubic-bezier(0.16, 1, 0.3, 1)  | entering elements                |
| `ease-in-out`     | cubic-bezier(0.65, 0, 0.35, 1) | moving elements                  |

A global `@media (prefers-reduced-motion: reduce)` rule sets transform animations to none and
durations to at most 1 ms except opacity fades (UI-8 AC3).

## 3. Theme switching

- `<html data-theme="dark|light">`. The entry module (`src/main.tsx`, already a module script, so
  no CSP change) reads the stored choice from `localStorage` key `dw-theme` (`dark`, `light`,
  `system`) and sets the attribute before React mounts; `system` follows `prefers-color-scheme` and
  listens for changes.
- The stored value is a UI preference, not user data; it is not tied to the account and is not
  cleared by "Clear local data". The privacy notice gets one line saying so.
- To avoid a flash before the module runs, `index.html` sets `data-theme="dark"` and a matching
  background colour in the stylesheet; light-theme users may see one dark frame on a cold load.
  Accepted, because an inline script is not allowed by the CSP.

## 4. Component primitives

New folder `src/app/ui/` (presentational only, no stores, no services, so any chunk can import
them without pulling protected code; a boundary rule keeps it that way).

| Primitive        | Notes                                                                           |
| ---------------- | ------------------------------------------------------------------------------- |
| `Button`         | variants primary, secondary, ghost, danger; sizes sm, md; `loading` keeps width |
| `IconButton`     | requires `label` (accessible name), tooltip shows it                            |
| `Field`          | replaces `FormField`: label, hint, error wired with `aria-describedby`          |
| `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch` | token-styled native elements    |
| `Card`, `Panel`  | `Panel` has a header row (title, actions) for Grafana-style grids               |
| `Tabs`           | roving tabindex, animated indicator                                             |
| `Badge`, `StatusChip` | icon required for status variants                                          |
| `Tooltip`, `Popover`, `Menu` | native `popover` attribute where supported, focus-managed fallback  |
| `Dialog`, `Drawer` | native `<dialog>`, focus trap and return, enter and exit motion               |
| `Toast`          | `role="status"` region, slide-in, pause on hover, no auto-dismiss for errors    |
| `Table`          | sticky header, tabular numbers, row hover, empty row                            |
| `EmptyState`, `Skeleton`, `Progress`, `Kbd`, `Divider` |                                           |

Existing components are migrated to these primitives view by view; behaviour, test ids and
accessible names stay the same.

## 5. App shell

```
┌──────────┬──────────────────────────────────────────────────────────────┐
│ logo     │ world switcher · · · · · · sync chip  wallet chip  theme  ◉   │ top bar 52 px
│          ├──────────────────────────────────────────────────────────────┤
│ nav      │ banners / notices (stacked, dismissible where allowed)       │
│ items    │                                                              │
│ (icons + │  page header: title, description, primary action            │
│  labels) │                                                              │
│          │  content (panels, tables, canvas)                            │
│ collapse │                                                              │
└──────────┴──────────────────────────────────────────────────────────────┘
 240 px (icons only 64 px below 1024 px)
```

- Active nav item: accent bar, bold label and `aria-current="page"`.
- View transitions: 200 ms cross-fade and 4 px rise of the content area on route change, skipped
  under reduced motion. The View Transitions API is used where available, a CSS class otherwise.

## 6. Landing page

```
[ logo  Data World ]                                     [ Log in ] [ Create account ]

        Supply-chain disruptions, simulated and provable.          ┌────────────────────┐
        Import your network, see what a failure would break,       │  animated graph     │
        and anchor the result so anyone can check it.              │  preview (SVG)      │
        [ Create account ]  [ Log in ]                             └────────────────────┘
        Demonstration app · synthetic sample data · Base Sepolia test network

How it works     ① Import → ② Explore → ③ Simulate → ④ Report → ⑤ Anchor   (connector line draws in)

Key features     2 × 3 grid of cards (icon, title, one sentence)

Provenance and trust   short text + small diagram: record → hash → Base Sepolia → anyone verifies
                       "A check proves the record was not changed. It does not prove the event happened."

Ready to try it?  [ Create account ]  [ Log in ]

footer: privacy notice · GitHub · © Data World
```

Copy above is illustrative; final copy is reviewed against the main-spec wording rules.

- **Hero background:** a subtle radial glow in `brand-2` over `bg`, and a faint dot grid (Vercel
  style), both CSS only.
- **Graph preview:** ~12 nodes and ~16 edges in an inline SVG component. A loop of 6 to 8 s: one
  node is marked disrupted (red ring, icon), the effect travels along edges (stroke-dashoffset), two
  or three nodes turn affected (amber dashed ring), one alternative path lights up (blue). Pauses
  when off-screen (`IntersectionObserver`) and when the tab is hidden. Reduced motion: final state,
  no animation. `aria-hidden`, with a visually hidden sentence describing it.
- **Scroll reveal:** sections fade and rise 12 px when 15% visible (`IntersectionObserver`, one
  shared observer). Content is visible by default; the class that hides it is added only after
  JavaScript runs, so no-JS and slow devices see everything.
- **Performance:** the landing route stays a lazy chunk; the preview and reveal code live in it;
  target under 25 kB gzip for the landing chunk excluding fonts.

## 7. Auth pages

Centred card (max 420 px) on the hero background without the graph; logo above; footer link to the
privacy notice. Forms use `Field` and `Button`; loading states on submit; existing messages and
order unchanged.

## 8. Protected views (summary)

| View          | Layout                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------ |
| Dashboard     | page header; 4 metric panels (count-up numbers); world summary panel; provenance panel; sync panel; empty state with "Import data" / "Open the sample" |
| Import        | horizontal stepper; each step a panel; issue table restyled; sticky footer with Back / Next |
| Explorer      | full-bleed canvas; floating toolbar (search, filters, fit, compare); legend panel bottom-left; inspector drawer on the right; scenario strip bottom |
| Scenario Lab  | two columns: scenario builder panel, results panel with diff table                          |
| Reports       | report document styling for screen and print; saved reports table                           |
| Provenance    | record cards with status chip, transaction list, actions in a menu                          |
| Verify        | drop zone for the bundle, result panel with meaning text                                    |
| Backup & Data | sections as panels: export, restore, cloud backups, stored files                            |
| Account       | settings sections as panels: profile, password, sessions, wallet, data and storage, removal  |

Explorer nodes keep their structure (stripe, icon, label, state badge) with new tokens; the
"spread" animation on applying a scenario is a 400 ms staged ring fade along hop order, skipped
above 300 visible nodes (performance) and under reduced motion.

## 9. Motion implementation

- CSS transitions and keyframes for all subtle motion.
- `IntersectionObserver` and the Web Animations API for the landing preview and reveal.
- No animation library in the first pass. If a later batch needs spring physics or layout
  animation, Motion (`motion` package, `LazyMotion` with `domAnimation`, about 15 kB gzip) is
  proposed with a size check and loaded only on the routes that use it.

## 10. Placeholder logo

`src/app/ui/Logo.tsx` and `public/brand/logo.svg`: a geometric mark (three linked nodes in a
rounded square, using `accent` and `brand-2`) plus the word mark "Data World" in the interface
font. Favicon and PWA icons are generated from the SVG by a script (`scripts/brand-icons.ts`) so
the owner's logo replaces one file and reruns the script.

## 11. Testing

- Unit: token contrast table for both themes; primitives (roles, names, keyboard, disabled reason).
- Repository: no raw colours in components; `src/app/ui` imports no stores or services.
- Playwright: existing suite unchanged in behaviour; `viewports.spec.ts` extended to both themes
  and the landing page; a reduced-motion run of the landing page; a screenshot task (not a pixel
  diff) that saves screenshots per page, theme and width for owner review.
- Budgets: `check:chunks` and the precache size, plus a new landing-chunk size check.

## 12. Risks

| Risk                                     | Mitigation                                                 |
| ---------------------------------------- | ---------------------------------------------------------- |
| Brand colours fail contrast              | Adjust lightness per theme; contrast test blocks merges    |
| Restyle breaks tests that match classes  | Tests use roles and text; update presentation-only asserts |
| Explorer slows down                      | No change to node count of DOM elements; perf runs per batch |
| Theme flash on cold load (no inline JS)  | Dark default plus stylesheet background; accepted          |
| Scope creep                              | Behaviour changes are out of scope; batches with review    |
