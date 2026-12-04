// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ThemeControl } from './ThemeControl';
import { initTheme, THEME_STORAGE_KEY } from './theme';

let stop: (() => void) | null = null;
beforeEach(() => {
  window.localStorage.clear();
  stop = initTheme();
});
afterEach(() => {
  cleanup();
  stop?.();
});

describe('ThemeControl', () => {
  it('is a radio group named Theme with Dark, Light and System', () => {
    render(<ThemeControl />);
    const group = screen.getByRole('group', { name: 'Theme' });
    expect(group).toBeTruthy();
    const names = screen
      .getAllByRole('radio')
      .map((r) => (r as HTMLInputElement).labels?.[0]?.textContent);
    expect(names).toEqual(['Dark', 'Light', 'System']);
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Dark' }).checked).toBe(true);
  });

  it('switches the theme and stores the choice on this device', async () => {
    const user = userEvent.setup();
    render(<ThemeControl />);
    await user.click(screen.getByRole('radio', { name: 'Light' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Light' }).checked).toBe(true);
  });

  it('works from the keyboard with the arrow keys', async () => {
    const user = userEvent.setup();
    render(<ThemeControl />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Dark' }));
    await user.keyboard('{ArrowRight}');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Light' }));
  });

  it('can be used twice on a page without joining the groups', () => {
    render(
      <>
        <ThemeControl />
        <ThemeControl />
      </>,
    );
    const names = new Set(screen.getAllByRole('radio').map((r) => r.getAttribute('name')));
    expect(names.size).toBe(2);
  });

  it('has no axe violations', async () => {
    const { container } = render(<ThemeControl />);
    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });
});
