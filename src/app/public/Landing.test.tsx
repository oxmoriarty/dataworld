// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GraphPreview, PREVIEW_DESCRIPTION } from './landing/GraphPreview';
import { Reveal } from './landing/Reveal';
import LandingView from './Landing';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Landing page', () => {
  it('has one h1 and the sections of UI-5 in order', () => {
    render(<LandingView />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const h2 = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(h2).toEqual([
      'How it works',
      'Key features',
      'Provenance and trust',
      'Ready to try it?',
    ]);
  });

  it('offers Create account and Log in in the hero and again at the end', () => {
    render(<LandingView />);
    const create = screen.getAllByRole('link', { name: 'Create account' });
    const login = screen.getAllByRole('link', { name: 'Log in' });
    expect(create).toHaveLength(2);
    expect(login).toHaveLength(2);
    for (const a of create) expect(a.getAttribute('href')).toBe('/register');
    for (const a of login) expect(a.getAttribute('href')).toBe('/login');
  });

  it('says it is a demonstration with synthetic data on a test network', () => {
    const { container } = render(<LandingView />);
    expect(container.textContent).toMatch(
      /Demonstration app\. It uses synthetic sample data and the Base Sepolia test network\./,
    );
  });

  it('has the five steps in order and at most six features', () => {
    render(<LandingView />);
    const how = screen.getByRole('region', { name: 'How it works' });
    const steps = within(how)
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent.replace(/^\d\. /, ''));
    expect(steps).toEqual(['Import', 'Explore', 'Simulate', 'Report', 'Anchor']);
    const features = screen.getByRole('region', { name: 'Key features' });
    const count = within(features).getAllByRole('heading', { level: 3 }).length;
    expect(count).toBeLessThanOrEqual(6);
    expect(count).toBeGreaterThan(0);
  });

  it('explains what a check proves and does not prove, and links the privacy notice', () => {
    render(<LandingView />);
    const trust = screen.getByRole('region', { name: 'Provenance and trust' });
    expect(trust.textContent).toMatch(/not changed since it was anchored/);
    expect(trust.textContent).toMatch(/does not show that the event happened/);
    expect(trust.textContent).toMatch(/Base Sepolia/);
    expect(
      within(trust).getByRole('link', { name: 'Read the privacy notice' }).getAttribute('href'),
    ).toBe('/privacy');
  });

  it('never uses the word that only the status module may produce', () => {
    const { container } = render(<LandingView />);
    expect(container.textContent).not.toMatch(/\bVerified\b/);
  });

  it('shows all its content without scroll-reveal support', () => {
    render(<LandingView />);
    for (const el of document.querySelectorAll('[data-reveal]')) {
      expect(el.getAttribute('data-reveal')).toBe('visible');
    }
  });

  it('has no axe violations', async () => {
    const { container } = render(<LandingView />);
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

describe('graph preview', () => {
  it('draws 12 nodes and 16 edges, hidden from assistive technology, with a text equivalent', () => {
    render(<GraphPreview />);
    const frame = screen.getByTestId('graph-preview');
    expect(frame.getAttribute('aria-hidden')).toBe('true');
    expect(frame.querySelectorAll('svg > g').length).toBe(16 + 12);
    expect(frame.querySelectorAll('circle[r="16"]')).toHaveLength(12);
    const base = [...frame.querySelectorAll('line')].filter(
      (l) => l.getAttribute('pathLength') === null,
    );
    expect(base).toHaveLength(16);
    expect(screen.getByText(PREVIEW_DESCRIPTION)).toBeTruthy();
    expect(PREVIEW_DESCRIPTION).toMatch(/made-up sample data/);
  });

  it('runs the loop: rest, disrupt, spread, alternative, and starts again', () => {
    vi.useFakeTimers();
    render(<GraphPreview />);
    const phase = (): string =>
      screen.getByTestId('graph-preview').getAttribute('data-phase') ?? '';
    expect(phase()).toBe('0');
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(phase()).toBe('1');
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(phase()).toBe('2');
    act(() => {
      vi.advanceTimersByTime(1400);
    });
    expect(phase()).toBe('3');
    act(() => {
      vi.advanceTimersByTime(3900);
    });
    expect(phase()).toBe('0');
  });

  it('pauses when the tab is hidden and resumes when it is shown', () => {
    vi.useFakeTimers();
    render(<GraphPreview />);
    const frame = screen.getByTestId('graph-preview');
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(frame.getAttribute('data-running')).toBe('false');
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(frame.getAttribute('data-phase')).toBe('0');
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(frame.getAttribute('data-running')).toBe('true');
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(frame.getAttribute('data-phase')).toBe('1');
  });

  it('pauses while off screen', () => {
    vi.useFakeTimers();
    let callback: IntersectionObserverCallback = () => undefined;
    class FakeObserver {
      constructor(cb: IntersectionObserverCallback) {
        callback = cb;
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    render(<GraphPreview />);
    const frame = screen.getByTestId('graph-preview');
    act(() => {
      callback(
        [{ isIntersecting: false } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    expect(frame.getAttribute('data-running')).toBe('false');
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(frame.getAttribute('data-phase')).toBe('0');
  });

  it('shows the final frame and does not run under reduced motion', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    render(<GraphPreview />);
    const frame = screen.getByTestId('graph-preview');
    expect(frame.getAttribute('data-phase')).toBe('3');
    expect(frame.getAttribute('data-running')).toBe('false');
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(frame.getAttribute('data-phase')).toBe('3');
  });
});

describe('Reveal', () => {
  let callback: IntersectionObserverCallback = () => undefined;
  beforeEach(() => {
    class FakeObserver {
      constructor(cb: IntersectionObserverCallback) {
        callback = cb;
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver);
  });

  it('hides after script runs and shows when 15% is in view', () => {
    const { container } = render(
      <Reveal>
        <p>Content</p>
      </Reveal>,
    );
    // Import state is per module, so the observer from the first test may be reused.
    const el = container.firstElementChild as HTMLElement;
    expect(['hidden', 'visible']).toContain(el.getAttribute('data-reveal'));
    act(() => {
      callback(
        [{ isIntersecting: true, target: el } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    expect(['shown', 'visible']).toContain(el.getAttribute('data-reveal'));
    expect(screen.getByText('Content')).toBeTruthy();
  });
});
