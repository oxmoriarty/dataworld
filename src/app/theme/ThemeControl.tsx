import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useId, useSyncExternalStore } from 'react';
import { getThemeChoice, setThemeChoice, subscribeTheme, type ThemeChoice } from './theme';

const OPTIONS: readonly { value: ThemeChoice; label: string; Icon: LucideIcon }[] = [
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'system', label: 'System', Icon: Monitor },
];

/**
 * Dark, Light or System (UI-1 AC3). Three native radio buttons in one group, so the arrow keys
 * move between them and a screen reader announces the group and the checked option. The choice
 * is stored on this device only (see `theme.ts`).
 */
export function ThemeControl() {
  const choice = useSyncExternalStore(subscribeTheme, getThemeChoice, getThemeChoice);
  const group = useId();
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="sr-only">Theme</legend>
      <div className="inline-flex rounded-control border border-border-strong p-0.5">
        {OPTIONS.map(({ value, label, Icon }) => (
          <label
            key={value}
            title={label}
            className="relative inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] px-2 text-small font-medium text-fg-muted transition-colors duration-fast has-[:checked]:bg-accent-soft has-[:checked]:text-fg hover:text-fg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
          >
            <input
              type="radio"
              name={group}
              value={value}
              checked={choice === value}
              onChange={() => {
                setThemeChoice(value);
              }}
              className="absolute inset-0 m-0 cursor-pointer opacity-0"
            />
            <Icon aria-hidden="true" size={16} />
            <span className="sr-only">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
