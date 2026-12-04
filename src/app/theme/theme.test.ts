// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME_CHOICE,
  getThemeChoice,
  initTheme,
  parseThemeChoice,
  resolveTheme,
  setThemeChoice,
  subscribeTheme,
  THEME_STORAGE_KEY,
} from './theme';

interface FakeMedia {
  matches: boolean;
  listeners: Set<() => void>;
}

function installMatchMedia(matches: boolean): FakeMedia {
  const media: FakeMedia = { matches, listeners: new Set() };
  window.matchMedia = ((): MediaQueryList =>
    ({
      get matches() {
        return media.matches;
      },
      addEventListener: (_type: string, l: () => void) => media.listeners.add(l),
      removeEventListener: (_type: string, l: () => void) => media.listeners.delete(l),
    }) as unknown as MediaQueryList) as typeof window.matchMedia;
  return media;
}

const attr = (): string | null => document.documentElement.getAttribute('data-theme');
let stop: (() => void) | null = null;

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.setAttribute('data-theme', 'dark');
});
afterEach(() => {
  stop?.();
  stop = null;
});

describe('theme choice', () => {
  it('parses unknown stored values as the default', () => {
    expect(parseThemeChoice('light')).toBe('light');
    expect(parseThemeChoice('system')).toBe('system');
    expect(parseThemeChoice('purple')).toBe(DEFAULT_THEME_CHOICE);
    expect(parseThemeChoice(null)).toBe(DEFAULT_THEME_CHOICE);
  });

  it('resolves System from the operating system', () => {
    expect(resolveTheme('system', true)).toBe('light');
    expect(resolveTheme('system', false)).toBe('dark');
    expect(resolveTheme('dark', true)).toBe('dark');
    expect(resolveTheme('light', false)).toBe('light');
  });

  it('applies the stored choice at start', () => {
    installMatchMedia(false);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    stop = initTheme();
    expect(getThemeChoice()).toBe('light');
    expect(attr()).toBe('light');
  });

  it('starts dark when nothing is stored, and ignores a bad value', () => {
    installMatchMedia(true);
    stop = initTheme();
    expect(attr()).toBe('dark');
    stop();
    window.localStorage.setItem(THEME_STORAGE_KEY, 'nonsense');
    stop = initTheme();
    expect(getThemeChoice()).toBe('dark');
    expect(attr()).toBe('dark');
  });

  it('stores a new choice under dw-theme only, and notifies subscribers', () => {
    installMatchMedia(false);
    stop = initTheme();
    let calls = 0;
    const off = subscribeTheme(() => {
      calls += 1;
    });
    setThemeChoice('light');
    expect(attr()).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(window.localStorage.length).toBe(1);
    expect(calls).toBe(1);
    off();
    setThemeChoice('dark');
    expect(calls).toBe(1);
  });

  it('follows the operating system live while the choice is System', () => {
    const media = installMatchMedia(false);
    stop = initTheme();
    setThemeChoice('system');
    expect(attr()).toBe('dark');
    media.matches = true;
    for (const l of media.listeners) l();
    expect(attr()).toBe('light');
    media.matches = false;
    for (const l of media.listeners) l();
    expect(attr()).toBe('dark');
  });

  it('ignores operating system changes when Dark or Light is chosen', () => {
    const media = installMatchMedia(false);
    stop = initTheme();
    setThemeChoice('dark');
    media.matches = true;
    for (const l of media.listeners) l();
    expect(attr()).toBe('dark');
  });

  it('removes its listeners when stopped', () => {
    const media = installMatchMedia(false);
    stop = initTheme();
    expect(media.listeners.size).toBe(1);
    stop();
    stop = null;
    expect(media.listeners.size).toBe(0);
  });

  it('follows a change made in another tab', () => {
    installMatchMedia(false);
    stop = initTheme();
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY }));
    expect(getThemeChoice()).toBe('light');
    expect(attr()).toBe('light');
  });

  it('still switches when storage refuses writes', () => {
    installMatchMedia(false);
    stop = initTheme();
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error('quota');
    };
    try {
      setThemeChoice('light');
    } finally {
      Storage.prototype.setItem = original;
    }
    expect(attr()).toBe('light');
  });
});
