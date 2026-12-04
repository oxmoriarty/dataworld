// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vitest';
import LandingView from './Landing';

const HEADLINE = 'Visualize, and interact with data';
const SUBTITLE = 'Meet DataWorld. Your workspace for visualizing and interacting with data';
const FOCUSABLE =
  'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"]), [contenteditable]';

function setVisibility(state: 'visible' | 'hidden'): void {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

afterEach(() => {
  cleanup();
  setVisibility('visible');
});

describe('Landing page (single-screen hero)', () => {
  it('has one h1 with the exact headline, and the exact subtitle', () => {
    const { container } = render(<LandingView />);
    const h1 = screen.getAllByRole('heading', { level: 1 });
    expect(h1).toHaveLength(1);
    expect(h1[0]?.textContent).toBe(HEADLINE);
    expect(screen.getByText(SUBTITLE).tagName).toBe('P');
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0);
    expect(container.querySelector('header, footer, nav')).toBeNull();
  });

  it('offers Log in to /login and Get started (top right and centre) to /register', () => {
    render(<LandingView />);
    const login = screen.getAllByRole('link', { name: 'Log in' });
    const start = screen.getAllByRole('link', { name: 'Get started' });
    expect(login).toHaveLength(1);
    expect(start).toHaveLength(2);
    expect(login[0]?.getAttribute('href')).toBe('/login');
    for (const a of start) expect(a.getAttribute('href')).toBe('/register');
  });

  it('has exactly three focusable elements, all of them the links', () => {
    const { container } = render(<LandingView />);
    const focusable = [...container.querySelectorAll(FOCUSABLE)];
    expect(focusable).toHaveLength(3);
    expect(focusable.every((el) => el.tagName === 'A')).toBe(true);
  });

  it('hides the floating cards and the app preview from assistive technology', () => {
    const { container } = render(<LandingView />);
    for (const id of ['hero-cards', 'app-preview']) {
      const el = screen.getByTestId(id);
      expect(el.getAttribute('aria-hidden')).toBe('true');
      expect(el.querySelector(FOCUSABLE)).toBeNull();
    }
    const cards = [...container.querySelectorAll('[data-card]')].map((c) =>
      c.getAttribute('data-card'),
    );
    expect(cards).toEqual(['impact', 'saved', 'routes', 'anchored', 'map']);
    // Every decorative piece sits inside one of the two hidden containers.
    for (const el of container.querySelectorAll('[data-card]')) {
      expect(el.closest('[aria-hidden="true"]')).not.toBeNull();
    }
  });

  it('has the card content of the design and nothing else in the preview', () => {
    const { container } = render(<LandingView />);
    const cards = screen.getByTestId('hero-cards');
    for (const text of [
      'Impact report',
      '3 sites affected.',
      'Scenario: Quillmere Silicon Works offline',
      'Scenario saved: Port closure',
      '2 alternative routes found',
      'Record anchored on Base Sepolia',
      'Disruption map',
    ]) {
      expect(cards.textContent).toContain(text);
    }
    const map = cards.querySelector('[data-card="map"] svg[viewBox="0 0 126 72"]');
    expect(map?.querySelectorAll('circle')).toHaveLength(7);
    expect(map?.querySelectorAll('line')).toHaveLength(8);

    const preview = screen.getByTestId('app-preview');
    for (const text of ['Dashboard', 'Explorer', 'Scenario Lab', 'Sample world', 'Synced']) {
      expect(preview.textContent).toContain(text);
    }
    expect(preview.textContent).toContain('Run scenario');
    // No graph, artwork, emoji or "Supplier offline" chip in the preview or anywhere else.
    expect(
      preview.querySelector('svg circle, svg line, canvas, [data-testid="graph-preview"]'),
    ).toBe(null);
    expect(container.textContent).not.toContain('Supplier offline');
    expect(container.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it('has none of the discarded sections, notices or links', () => {
    const { container } = render(<LandingView />);
    for (const text of [
      'How it works',
      'Key features',
      'Provenance and trust',
      'Ready to try it?',
      'Create account',
      'Privacy',
      'Demonstration app',
      'See what a supply-chain failure would reach',
    ]) {
      expect(container.textContent).not.toContain(text);
    }
    expect(container.querySelector('[data-reveal], [data-testid="graph-preview"]')).toBeNull();
    expect(screen.queryByRole('region')).toBeNull();
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });

  it('never uses the word that only the status module may produce', () => {
    const { container } = render(<LandingView />);
    expect(container.textContent).not.toMatch(/\bVerified\b/);
  });

  it('uses no inline style, so the content security policy needs no exception', () => {
    const { container } = render(<LandingView />);
    expect(container.querySelector('[style]')).toBeNull();
  });

  it('marks the drift as paused while the tab is hidden and running again when shown', () => {
    const { container } = render(<LandingView />);
    const root = container.firstElementChild;
    expect(root?.getAttribute('data-drift')).toBe('running');
    setVisibility('hidden');
    expect(root?.getAttribute('data-drift')).toBe('paused');
    setVisibility('visible');
    expect(root?.getAttribute('data-drift')).toBe('running');
  });

  it('gives every floating card its own drift duration of 6 to 11 s and a different delay', () => {
    const { container } = render(<LandingView />);
    const settings = [...container.querySelectorAll('[data-card]')].map((el) => {
      const classes = el.className.split(/\s+/);
      const pick = (name: string): string =>
        classes.find((c) => c.startsWith(`[--${name}:`))?.slice(name.length + 4, -1) ?? '';
      return { dur: pick('dur'), delay: pick('wait') };
    });
    expect(new Set(settings.map((s) => s.dur)).size).toBe(settings.length);
    expect(new Set(settings.map((s) => s.delay)).size).toBe(settings.length);
    for (const { dur } of settings) {
      const seconds = Number.parseFloat(dur);
      expect(seconds).toBeGreaterThanOrEqual(6);
      expect(seconds).toBeLessThanOrEqual(11);
    }
  });

  it('has no axe violations', async () => {
    const { container } = render(<LandingView />);
    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
    });
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});
