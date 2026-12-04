# Data World UI and UX redesign: Requirements (Draft 1)

Status: APPROVED by the owner (December 2026). Location: `.kiro/specs/data-world/ui-redesign/`.

## Introduction

Data World works, but its interface is plain: default-looking forms, little visual hierarchy, no
landing page (the public `/` route still shows the P1.2 placeholder), and almost no motion. This spec
adds a visual and interaction layer on top of the existing app. It changes how the app looks and
feels, not what it does.

**Direction (owner, December 2026).**

- Feel: calm and professional like [Linear](https://linear.app/) and [Vercel](https://vercel.com/),
  combined with the data-dense, panel-based clarity of [Grafana](https://grafana.com/).
- Theme: a dark canvas plus a light theme.
- Brand: a placeholder logo now; the owner supplies the real logo after the redesign. Brand colours
  come from the owner's colour-theme image: **Midnight `#122C4F`, Pearl Perfect `#FBF9E4`, Noir
  `#000000`, Ocean `#5B88B2`** (design 2.1 maps them to roles with checked contrast).
- Landing page: hero with a product preview, "How it works" (import, explore, simulate, report,
  anchor), key features, the provenance and trust explanation, and a sign-up call to action. Sleek
  and uncluttered.
- Motion: subtle micro-interactions everywhere (hover, focus, press, view transitions) and richer
  motion where it helps (animated graph preview, scroll-revealed landing sections).

**Relationship to the main spec.** The main spec in `.kiro/specs/data-world/` (its
`requirements.md`, `design.md` and `tasks.md`) stays the authority for behaviour,
security, wording rules and data. Where this spec and the main spec disagree, the main spec wins,
except for purely visual matters (colour, type, spacing, layout, motion), where this spec wins.
Requirement ids here are prefixed `UI-` so they never clash with `R-` ids.

## Glossary

- **Token:** a named design value (colour, size, radius, shadow, duration) defined once in CSS and
  used by every component.
- **Primitive:** a shared component (button, input, card, dialog...) built from tokens.
- **Reduced motion:** the operating-system setting `prefers-reduced-motion: reduce`.
- **Theme:** dark or light. "System" follows the operating-system setting.

## Requirements

### UI-1 Design tokens and themes

**User story:** As a user, I want a consistent, polished look in both dark and light themes.

- AC1: All colours, type sizes, spacing, radii, shadows, borders and motion durations come from
  tokens. Components contain no raw colour values (a repository test enforces it, as
  `src/app/theme.test.ts` does today).
- AC2: Two complete themes, dark and light, with the same token names. Every text and background
  pair used in either theme meets WCAG 2.2 AA contrast (4.5:1 for body text, 3:1 for large text and
  for UI component boundaries and focus indicators), asserted by a test over the token table.
- AC3: A theme control offers Dark, Light and System. The choice is stored on the device only (not
  in the account), applies before first paint with no flash of the wrong theme, and works within the
  existing CSP (no inline script: the initial theme is set by the entry script before React mounts).
- AC4: The Explorer graph canvas is dark in both themes (owner decision).
- AC5: The four brand colours (Midnight, Pearl Perfect, Noir, Ocean) and the shades derived from
  them in design 2.1 are the only accent and brand colours. Status colours (success, warning,
  danger) are tuned to sit with them.

### UI-2 Typography

- AC1: One sans-serif family for the interface and one monospace family for hashes, ids, code and
  numbers in tables, both self-hosted in the build (the CSP forbids external font hosts).
- AC2: Fonts load with `font-display: swap`, add at most 150 kB (woff2) to the precache, and fall
  back to system fonts with similar metrics so layout does not jump.
- AC3: A fixed type scale (display, heading levels, body, small, caption) is used everywhere.
  Numbers in tables and metrics use tabular figures.

### UI-3 Component primitives

- AC1: A shared set replaces ad hoc styling: button (primary, secondary, ghost, danger; sizes;
  loading state), icon button, input, textarea, select, checkbox, radio, switch, form field with
  label, hint and error, card and panel, tabs, badge and status chip, tooltip, popover, dialog,
  drawer, toast, table, empty state, skeleton loader, progress, kbd (keyboard shortcut) and divider.
- AC2: Every primitive has visible hover, focus-visible, active and disabled states, and keeps the
  existing accessibility behaviour (accessible names, `aria-describedby` for reasons and errors,
  focus management in dialogs).
- AC3: Disabled-with-reason (R-16.4) stays visible text, not a tooltip only.
- AC4: No new UI framework or component library is added. Primitives are written in the repository
  with Tailwind and the existing `lucide-react` icons. A headless library may be proposed only with
  a size and accessibility comparison.

### UI-4 App shell and navigation

- AC1: A collapsible sidebar holds the protected navigation (Dashboard, Explorer, Import, Scenario
  Lab, Reports, Provenance, Verify, Backup & Data, Account) with icons and the active item marked by
  more than colour.
- AC2: A slim top bar holds the world switcher, the sync chip, the wallet chip, the theme control
  and the account menu. Banners and notices sit below it and never cover content.
- AC3: At 768 px to 1023 px the sidebar collapses to icons; the layout never scrolls horizontally
  (the existing viewport tests keep running).
- AC4: A command palette (Ctrl or Cmd + K) lists navigation targets, common actions (switch world,
  switch theme, Sync now) and the existing keyboard shortcuts. It is in the first release (owner
  decision). It is keyboard-first, uses the combobox and listbox pattern, and never runs an action
  that needs a confirmation without showing that confirmation.

### UI-5 Landing page

**User story:** As a visitor, I want to understand quickly what Data World does and how to start.

Owner decision (December 2026): the landing page replicates the composition of an owner-supplied
reference hero (single screen) with Data World content. It replaces the earlier multi-section
design; How it works, Key features, Provenance and trust, the closing call to action and the
footer are discarded.

- AC1: One screen only (full viewport height, nothing to scroll), no site header bar and no footer.
- AC2: Top right: "Log in" (outline pill, to `/login`) and "Get started" (filled pill, to `/register`).
- AC3: Centred: logo mark and "Data World", the headline exactly "Visualize, and interact with
  data" (two lines), the subtitle exactly "Meet DataWorld. Your workspace for visualizing and
  interacting with data", and one "Get started" pill (to `/register`).
- AC4: Buttons are light blue (Ocean Light `#8DB1D6` with a Midnight label) in both themes.
- AC5: Decorative floating cards with synthetic content (an impact report, "Scenario saved: Port
  closure", "2 alternative routes found", "Record anchored on Base Sepolia", a disruption map) and
  a mock app window rising from the bottom edge. Its top bar shows a "Sample world" tab, a "Synced"
  chip and a "Run scenario" pill (in place of the reference's avatars and Invite button); its
  content area is plain. No graph animation, no emoji and no "Supplier offline" chip.
- AC6: Each card drifts continuously around its own position, each with its own duration and
  delay, as long as the page is shown; no scroll-linked motion; paused when the tab is hidden;
  static under reduced motion.
- AC7: Only the three links are focusable; decorative elements are hidden from assistive
  technology; contrast meets AA in both themes.
- AC8: The page stays public, contains no application data, and imports nothing from the
  protected area. Landing-only code loads only on the landing route.
- AC9: No claims that cannot be checked (no "AI-powered", no "Verified").

### UI-6 Authentication pages

- AC1: Register, verify email, log in, forgot password and reset password share one centred card
  layout with the logo, consistent spacing and the primitives from UI-3.
- AC2: Behaviour, wording and error handling stay exactly as today (main spec R-13). Only the
  presentation changes.

### UI-7 Protected views

- AC1: Dashboard: panel grid in the Grafana spirit (world summary, scenario and report counts,
  provenance summary, sync state), with empty states that point to the next action.
- AC2: Import: a clear stepper (choose mode, files, mapping, preview, confirm) with the existing
  issue table restyled.
- AC3: Explorer: restyled toolbar, legend, filters and inspector as panels around the canvas; nodes
  and edges keep the main-spec state rules (icon plus text, never colour alone) with the new tokens.
  The graph performance budget is not made worse (docs/explorer-performance.md).
- AC4: Scenario Lab, Reports, Provenance, Verify, Backup & Data and Account use cards, tables and
  status chips from UI-3 consistently.
- AC5: Every view has designed empty, loading (skeleton) and error states.

### UI-8 Motion and micro-interactions

- AC1: Subtle motion on interactive elements: hover and press feedback, focus ring transitions,
  menu and dialog enter and exit, toast slide-in, tab indicator movement, view cross-fade on
  navigation. Durations 100 ms to 300 ms with shared easing tokens.
- AC2: Richer motion where it helps: the landing graph preview, scroll-revealed landing sections, a
  short "spread" animation when a scenario is applied in Explorer, and number count-up on dashboard
  metrics.
- AC3: Under reduced motion, all non-essential motion is removed (no movement, at most an opacity
  change) and the landing preview shows a still frame.
- AC4: Motion never delays an action, never blocks input, and never hides a status change. Content
  is visible without JavaScript-driven animation completing.
- AC5: Motion uses CSS transitions and keyframes, the Web Animations API, or a small library loaded
  lazily on the routes that need it. Any library is named in design with its size.

### UI-9 Brand placeholder

- AC1: A simple placeholder logo (word mark plus a geometric mark) in one SVG file and one React
  component, used in the top bar, auth pages, landing page, favicon and PWA icons.
- AC2: Replacing the placeholder with the owner's logo is a one-file change for the mark and a
  documented regeneration step for the icons.

### UI-10 Quality gates

- AC1: All existing tests keep passing (unit, Playwright, accessibility, wording, chunk, CSP and
  asset-scan checks). Tests are updated only where they assert on presentation, never to weaken a
  behaviour or wording check.
- AC2: axe finds no serious or critical violations on every page in both themes.
- AC3: Every page is checked at 768 px and 1280 px in both themes (extends `e2e/viewports.spec.ts`).
- AC4: The entry bundle grows by no more than 30 kB gzip, the precache by no more than 250 kB
  (fonts included); `check:chunks` budgets are not raised without owner approval.
- AC5: Each batch is reviewed with screenshots (desktop and 768 px, dark and light) before the next
  batch starts.

## Out of scope

- Changes to behaviour, data, sync, security rules or wording rules.
- The final logo and brand guidelines (owner supplies them later).
- Marketing pages beyond the landing page (pricing, blog, docs site).
- Mobile layouts below 768 px (main spec R-1.6).

## Owner decisions (December 2026)

1. Brand colours: Midnight `#122C4F`, Pearl Perfect `#FBF9E4`, Noir `#000000`, Ocean `#5B88B2`.
2. Fonts: Geist (interface) and Geist Mono (hashes, ids, code, numbers), self-hosted.
3. Command palette: in the first release.
4. Explorer canvas: dark in both themes.
5. Spec approved; it lives under `.kiro/specs/data-world/ui-redesign/`.
