# Data World UI and UX redesign: Tasks (Draft 1)

Status: DRAFT for owner review. No task has been started.

Each batch ends with screenshots (desktop and 768 px, dark and light) for the owner, one review,
and a push after CI is green. Behaviour, wording and security rules from the main spec do not
change.

## U0. Decisions (owner)

- [ ] U0.1 **[USER]** Approve this spec (requirements, design, tasks).
- [ ] U0.2 **[USER]** Provide the brand colour image or hex values (requirements, open item 1).
- [ ] U0.3 **[USER]** Choose fonts (Inter + JetBrains Mono, or Geist + Geist Mono), the command
  palette timing, and whether the Explorer canvas stays dark in the light theme.

## U1. Foundations

- [ ] U1.1 Tokens for both themes in `src/index.css` (colour roles from the brand image, type
  scale, spacing, radius, elevation, motion), reduced-motion rule, extended contrast test.
  - Req: UI-1 AC1, AC2, AC5; UI-2 AC3; UI-8 AC3.
- [ ] U1.2 Self-hosted fonts, preload, fallback metrics, precache budget check.
  - Req: UI-2 AC1, AC2.
- [ ] U1.3 Theme control (Dark, Light, System), stored on the device, applied before mount, no CSP
  change; privacy notice line.
  - Req: UI-1 AC3.
- [ ] U1.4 Placeholder logo component and SVG; icon generation script; favicon and PWA icons.
  - Req: UI-9.
- [ ] U1.5 Primitives in `src/app/ui/` with unit tests; boundary rule (no stores or services);
  repository rule (no raw colours in components).
  - Req: UI-3.

## U2. Prove the look (review gate)

- [ ] U2.1 Landing page: hero with animated graph preview, How it works, Key features, Provenance
  and trust, call to action, footer; scroll reveal; reduced-motion still frame; landing chunk budget.
  - Req: UI-5, UI-8 AC2 to AC5.
- [ ] U2.2 Log in page in the new auth layout.
  - Req: UI-6.
- [ ] U2.3 **[GATE]** Owner reviews screenshots of U2.1 and U2.2 in both themes and at both widths.
  Changes to the direction are made here, before the rollout.

## U3. Shell and simple views

- [ ] U3.1 App shell: sidebar, top bar, banners area, view transitions, responsive collapse.
  - Req: UI-4 AC1 to AC3, UI-8 AC1.
- [ ] U3.2 Remaining auth pages (register, verify email, forgot, reset).
  - Req: UI-6.
- [ ] U3.3 Dashboard panels with metrics, empty states and count-up.
  - Req: UI-7 AC1, AC5.
- [ ] U3.4 Import stepper, Account, Backup & Data.
  - Req: UI-7 AC2, AC4, AC5.

## U4. Data views

- [ ] U4.1 Explorer toolbar, legend, filters, inspector drawer, node and edge restyle, scenario
  spread animation; Explorer performance runs show no regression.
  - Req: UI-7 AC3, UI-8 AC2.
- [ ] U4.2 Scenario Lab and Reports (screen and print).
  - Req: UI-7 AC4, AC5.

## U5. Provenance and wallet

- [ ] U5.1 Provenance records, transactions, Verify page, wallet chip and panel.
  - Req: UI-7 AC4, AC5.

## U6. Finish

- [ ] U6.1 Command palette, if the owner chose it for this release.
  - Req: UI-4 AC4.
- [ ] U6.2 Full pass: axe in both themes, viewports in both themes, reduced-motion run, budgets,
  screenshots of every page.
  - Req: UI-10.
- [ ] U6.3 **[GATE]** Owner acceptance of the redesign.
- [ ] U6.4 Swap in the owner's logo (after U6.3, when supplied).
  - Req: UI-9 AC2.
