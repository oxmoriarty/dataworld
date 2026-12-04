/**
 * Theme choice (ui-redesign design 3, UI-1 AC3). The choice is Dark, Light or System and is kept
 * in `localStorage` under `dw-theme`, on this device only. It is a display preference, not user
 * data: it is not tied to the account and nothing here reads or writes anything else.
 *
 * `initTheme` runs in the entry module before React mounts, so the attribute on `<html>` is set
 * before the first paint of the app without an inline script (the CSP forbids one). Until then
 * `index.html` ships `data-theme="dark"`.
 */

export type ThemeChoice = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'dw-theme';
export const THEME_CHOICES: readonly ThemeChoice[] = ['dark', 'light', 'system'];
/** Used when nothing is stored, and matches the `data-theme` attribute in `index.html`. */
export const DEFAULT_THEME_CHOICE: ThemeChoice = 'dark';

const LIGHT_QUERY = '(prefers-color-scheme: light)';

export function parseThemeChoice(value: unknown): ThemeChoice {
  return value === 'dark' || value === 'light' || value === 'system' ? value : DEFAULT_THEME_CHOICE;
}

export function resolveTheme(choice: ThemeChoice, systemPrefersLight: boolean): ResolvedTheme {
  if (choice === 'system') return systemPrefersLight ? 'light' : 'dark';
  return choice;
}

function storageOf(win: Window): Storage | null {
  try {
    return win.localStorage;
  } catch {
    // Storage can be blocked. The theme then lasts for the page only.
    return null;
  }
}

function systemPrefersLight(win: Window): boolean {
  return typeof win.matchMedia === 'function' && win.matchMedia(LIGHT_QUERY).matches;
}

let current: ThemeChoice = DEFAULT_THEME_CHOICE;
const listeners = new Set<() => void>();

function apply(win: Window): void {
  win.document.documentElement.setAttribute(
    'data-theme',
    resolveTheme(current, systemPrefersLight(win)),
  );
}

function notify(): void {
  for (const listener of listeners) listener();
}

export function getThemeChoice(): ThemeChoice {
  return current;
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Stores and applies a new choice. A storage failure does not stop the theme from changing. */
export function setThemeChoice(next: ThemeChoice, win: Window = window): void {
  current = next;
  try {
    storageOf(win)?.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Quota or privacy mode: keep the choice for this page.
  }
  apply(win);
  notify();
}

/**
 * Reads the stored choice, applies it, and keeps the page in step with the operating system (when
 * the choice is System) and with other tabs. Returns a function that removes the listeners.
 */
export function initTheme(win: Window = window): () => void {
  let stored: string | null = null;
  try {
    stored = storageOf(win)?.getItem(THEME_STORAGE_KEY) ?? null;
  } catch {
    stored = null;
  }
  current = parseThemeChoice(stored);
  apply(win);
  notify();

  const media = typeof win.matchMedia === 'function' ? win.matchMedia(LIGHT_QUERY) : null;
  const onSystemChange = (): void => {
    if (current === 'system') apply(win);
  };
  const onStorage = (event: StorageEvent): void => {
    if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
    let value: string | null = null;
    try {
      value = storageOf(win)?.getItem(THEME_STORAGE_KEY) ?? null;
    } catch {
      value = null;
    }
    current = parseThemeChoice(value);
    apply(win);
    notify();
  };
  media?.addEventListener('change', onSystemChange);
  win.addEventListener('storage', onStorage);
  return () => {
    media?.removeEventListener('change', onSystemChange);
    win.removeEventListener('storage', onStorage);
  };
}
