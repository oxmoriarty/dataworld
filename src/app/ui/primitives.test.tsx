// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { Activity, Inbox, Plus } from 'lucide-react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  Divider,
  Drawer,
  EmptyState,
  Field,
  IconButton,
  Input,
  Kbd,
  Menu,
  Panel,
  Popover,
  Progress,
  Radio,
  Select,
  Skeleton,
  StatusChip,
  Switch,
  Table,
  Tabs,
  Textarea,
  TOAST_DURATION_MS,
  ToastProvider,
  Tooltip,
  useToast,
} from './index';

afterEach(cleanup);

async function noViolations(container: HTMLElement): Promise<void> {
  const results = await axe.run(container);
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

describe('Button', () => {
  it('is a button with its text as the name and calls onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('activates with Enter and Space', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Save</Button>);
    await user.tab();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('does not submit a form unless it is a submit button', () => {
    expect(render(<Button>A</Button>).container.querySelector('button')?.type).toBe('button');
  });

  it('shows the reason a disabled button is disabled as visible text, linked by aria-describedby', () => {
    render(<Button disabledReason="Connect a wallet first.">Anchor</Button>);
    const button = screen.getByRole('button', { name: 'Anchor' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    const reason = screen.getByText('Connect a wallet first.');
    expect(reason.isConnected).toBe(true);
    expect(button.getAttribute('aria-describedby')).toBe(reason.id);
    expect(button.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('keeps its label and marks itself busy while loading', () => {
    render(<Button loading>Log in</Button>);
    const button = screen.getByRole('button', { name: 'Log in' });
    expect(button.getAttribute('aria-busy')).toBe('true');
  });

  it('does not click while disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it.each(['primary', 'secondary', 'ghost', 'danger'] as const)(
    '%s has no axe violations',
    async (v) => {
      const { container } = render(<Button variant={v}>Label</Button>);
      await noViolations(container);
    },
  );
});

describe('IconButton and Tooltip', () => {
  it('takes its accessible name from label', () => {
    render(<IconButton label="Add world" icon={<Plus />} />);
    expect(screen.getByRole('button', { name: 'Add world' })).toBeTruthy();
  });

  it('shows the label as a tooltip on focus and hides it on Escape', async () => {
    const user = userEvent.setup();
    render(<IconButton label="Add world" icon={<Plus />} />);
    expect(screen.queryByRole('tooltip')).toBeNull();
    await user.tab();
    expect(screen.getByRole('tooltip').textContent).toBe('Add world');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('shows on hover and hides when the pointer leaves', async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Hint">
        <button type="button">Target</button>
      </Tooltip>,
    );
    await user.hover(screen.getByRole('button', { name: 'Target' }));
    expect(screen.getByRole('tooltip')).toBeTruthy();
    await user.unhover(screen.getByRole('button', { name: 'Target' }));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});

describe('Field and controls', () => {
  it('wires label, hint and error to the control', () => {
    render(
      <Field label="Email address" hint="We never share it." error="Enter your email address.">
        {(control) => <Input {...control} type="email" />}
      </Field>,
    );
    const input = screen.getByLabelText('Email address');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const described = (input.getAttribute('aria-describedby') ?? '').split(' ');
    expect(described).toHaveLength(2);
    const texts = described.map((id) => document.getElementById(id)?.textContent);
    expect(texts).toEqual(['We never share it.', 'Error: Enter your email address.']);
  });

  it('has no description and is valid without hint or error', () => {
    render(<Field label="Name">{(control) => <Input {...control} />}</Field>);
    const input = screen.getByLabelText('Name');
    expect(input.getAttribute('aria-describedby')).toBeNull();
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });

  it('renders Textarea and Select with labels', () => {
    render(
      <>
        <Field label="Notes">{(c) => <Textarea {...c} />}</Field>
        <Field label="Kind">
          {(c) => (
            <Select {...c}>
              <option>One</option>
            </Select>
          )}
        </Field>
      </>,
    );
    expect(screen.getByRole('textbox', { name: 'Notes' })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Kind' })).toBeTruthy();
  });

  it('toggles Checkbox, Radio and Switch from the keyboard', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Checkbox label="Remember me" hint="On this device." />
        <Radio label="Option A" name="g" />
        <Switch label="Reduce motion" />
      </>,
    );
    const check = screen.getByRole('checkbox', { name: 'Remember me' });
    expect(check.getAttribute('aria-describedby')).toBeTruthy();
    await user.click(check);
    expect((check as HTMLInputElement).checked).toBe(true);
    const sw = screen.getByRole('switch', { name: 'Reduce motion' });
    sw.focus();
    await user.keyboard(' ');
    expect((sw as HTMLInputElement).checked).toBe(true);
    await user.click(screen.getByRole('radio', { name: 'Option A' }));
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Option A' }).checked).toBe(true);
  });

  it('keeps disabled controls disabled', () => {
    render(
      <>
        <Input aria-label="x" disabled />
        <Checkbox label="y" disabled />
        <Switch label="z" disabled />
      </>,
    );
    for (const el of [
      screen.getByLabelText('x'),
      screen.getByLabelText('y'),
      screen.getByLabelText('z'),
    ]) {
      expect((el as HTMLInputElement).disabled).toBe(true);
    }
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <form>
        <Field label="Email" error="Required">
          {(c) => <Input {...c} />}
        </Field>
        <Checkbox label="C" />
        <Switch label="S" />
      </form>,
    );
    await noViolations(container);
  });
});

describe('Card, Panel, Badge, StatusChip, EmptyState, Skeleton, Progress, Kbd, Divider', () => {
  it('Panel is a labelled region with a heading and actions', () => {
    render(
      <Panel title="Sync" actions={<Button>Refresh</Button>}>
        <p>body</p>
      </Panel>,
    );
    const region = screen.getByRole('region', { name: 'Sync' });
    expect(within(region).getByRole('heading', { level: 2, name: 'Sync' })).toBeTruthy();
    expect(within(region).getByRole('button', { name: 'Refresh' })).toBeTruthy();
  });

  it('Panel takes a heading level', () => {
    render(
      <Panel title="Inner" level={3}>
        x
      </Panel>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Inner' })).toBeTruthy();
  });

  it('StatusChip shows an icon and text, the icon hidden from assistive technology', () => {
    const { container } = render(
      <StatusChip tone="success" icon={Activity}>
        Synced
      </StatusChip>,
    );
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.textContent).toBe('Synced');
  });

  it('Badge, Card and Divider render', () => {
    const { container } = render(
      <>
        <Badge>3</Badge>
        <Card>c</Card>
        <Divider />
        <Divider orientation="vertical" />
      </>,
    );
    expect(container.textContent).toBe('3c');
    expect(screen.getAllByRole('separator')).toHaveLength(2);
  });

  it('EmptyState names what is missing and offers the next action', () => {
    render(
      <EmptyState
        icon={Inbox}
        title="No worlds yet"
        description="Import data to start."
        action={<Button>Import data</Button>}
      />,
    );
    expect(screen.getByRole('heading', { name: 'No worlds yet' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Import data' })).toBeTruthy();
  });

  it('Skeleton is hidden from assistive technology', () => {
    const { container } = render(<Skeleton />);
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  });

  it('Progress reports its value, and has no value when indeterminate', () => {
    const { rerender } = render(<Progress label="Import" value={40} />);
    const bar = screen.getByRole('progressbar', { name: 'Import' });
    expect(bar.getAttribute('aria-valuenow')).toBe('40');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
    rerender(<Progress label="Import" />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBeNull();
  });

  it('Kbd renders a kbd element', () => {
    const { container } = render(<Kbd>Ctrl</Kbd>);
    expect(container.querySelector('kbd')?.textContent).toBe('Ctrl');
  });
});

describe('Tabs', () => {
  function Example() {
    return (
      <Tabs
        label="Views"
        tabs={[
          { id: 'a', label: 'Alpha', panel: <p>Alpha panel</p> },
          { id: 'b', label: 'Beta', panel: <p>Beta panel</p> },
          { id: 'c', label: 'Gamma', panel: <p>Gamma panel</p>, disabled: true },
        ]}
      />
    );
  }

  it('selects the first tab and shows only its panel', () => {
    render(<Example />);
    expect(screen.getByRole('tablist', { name: 'Views' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Alpha' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').textContent).toBe('Alpha panel');
    expect(screen.queryByText('Beta panel')).toBeNull();
  });

  it('uses a roving tabindex and moves with arrows, skipping disabled tabs', async () => {
    const user = userEvent.setup();
    render(<Example />);
    expect(screen.getByRole('tab', { name: 'Alpha' }).tabIndex).toBe(0);
    expect(screen.getByRole('tab', { name: 'Beta' }).tabIndex).toBe(-1);
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Beta' }));
    expect(screen.getByRole('tabpanel').textContent).toBe('Beta panel');
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Alpha' }));
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Beta' }));
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Alpha' }));
  });

  it('selects on click', async () => {
    render(<Example />);
    await userEvent.click(screen.getByRole('tab', { name: 'Beta' }));
    expect(screen.getByRole('tabpanel').textContent).toBe('Beta panel');
  });

  it('has no axe violations', async () => {
    const { container } = render(<Example />);
    await noViolations(container);
  });
});

describe('Popover', () => {
  it('opens a named dialog panel and closes on Escape, returning focus to the trigger', async () => {
    const user = userEvent.setup();
    render(
      <Popover trigger="Filters" label="Filters panel">
        <p>content</p>
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Filters' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('dialog', { name: 'Filters panel' })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('closes on a press outside', async () => {
    const user = userEvent.setup();
    render(
      <>
        <p>outside</p>
        <Popover trigger="Open" label="P">
          x
        </Popover>
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(screen.getByText('outside'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Menu', () => {
  function Example({ onSelect }: { onSelect: (id: string) => void }) {
    return (
      <Menu
        trigger="Actions"
        label="Record actions"
        items={[
          {
            id: 'one',
            label: 'One',
            onSelect: () => {
              onSelect('one');
            },
          },
          {
            id: 'two',
            label: 'Two',
            onSelect: () => {
              onSelect('two');
            },
            disabled: true,
          },
          {
            id: 'three',
            label: 'Three',
            onSelect: () => {
              onSelect('three');
            },
            tone: 'danger',
          },
        ]}
      />
    );
  }

  it('opens with the first item focused and moves with arrows, skipping disabled items', async () => {
    const user = userEvent.setup();
    render(<Example onSelect={vi.fn()} />);
    const trigger = screen.getByRole('button', { name: 'Actions' });
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    await user.click(trigger);
    expect(screen.getByRole('menu', { name: 'Record actions' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'One' }));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Three' }));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'One' }));
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Three' }));
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'One' }));
  });

  it('activates an item with Enter, closes, and returns focus', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Example onSelect={onSelect} />);
    const trigger = screen.getByRole('button', { name: 'Actions' });
    await user.click(trigger);
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('three');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('closes on Escape and on Tab', async () => {
    const user = userEvent.setup();
    render(<Example onSelect={vi.fn()} />);
    const trigger = screen.getByRole('button', { name: 'Actions' });
    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    await user.click(trigger);
    await user.keyboard('{Tab}');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('opens from the trigger with the down arrow', async () => {
    const user = userEvent.setup();
    render(<Example onSelect={vi.fn()} />);
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menu')).toBeTruthy();
  });
});

describe('Dialog and Drawer', () => {
  function Example({ drawer = false }: { drawer?: boolean }) {
    const [open, setOpen] = useState(false);
    const close = (): void => {
      setOpen(false);
    };
    const Surface = drawer ? Drawer : Dialog;
    return (
      <>
        <button
          type="button"
          onClick={() => {
            setOpen(true);
          }}
        >
          Open it
        </button>
        <Surface
          open={open}
          onClose={close}
          title="Confirm"
          description="Check this."
          footer={<Button onClick={close}>Done</Button>}
        >
          <p>Body</p>
        </Surface>
      </>
    );
  }

  it.each([false, true])('opens as a named, described modal (drawer: %s)', async (drawer) => {
    const user = userEvent.setup();
    render(<Example drawer={drawer} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Open it' }));
    const dialog = screen.getByRole('dialog', { name: 'Confirm' });
    expect(dialog.getAttribute('aria-describedby')).toBeTruthy();
    expect(within(dialog).getByRole('heading', { level: 2, name: 'Confirm' })).toBeTruthy();
    expect(within(dialog).getByText('Body')).toBeTruthy();
  });

  it('closes with Escape and returns focus to the control that opened it', async () => {
    const user = userEvent.setup();
    render(<Example />);
    const opener = screen.getByRole('button', { name: 'Open it' });
    await user.click(opener);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('closes with the Close button and the footer button', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(screen.getByRole('button', { name: 'Open it' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Open it' }));
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Toast', () => {
  function Trigger({ tone }: { tone?: 'error' | 'success' }) {
    const toast = useToast();
    return (
      <button
        type="button"
        onClick={() => {
          toast.show({ message: 'Saved', ...(tone ? { tone } : {}) });
        }}
      >
        Show
      </button>
    );
  }

  it('announces in a status region and goes away after the duration', () => {
    vi.useFakeTimers();
    try {
      render(
        <ToastProvider>
          <Trigger tone="success" />
        </ToastProvider>,
      );
      act(() => {
        screen.getByRole('button', { name: 'Show' }).click();
      });
      const region = screen.getByRole('status', { name: 'Notifications' });
      expect(within(region).getByText('Saved')).toBeTruthy();
      act(() => {
        vi.advanceTimersByTime(TOAST_DURATION_MS + 10);
      });
      expect(within(region).queryByText('Saved')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('never dismisses an error by itself, and exposes it as an alert', () => {
    vi.useFakeTimers();
    try {
      render(
        <ToastProvider>
          <Trigger tone="error" />
        </ToastProvider>,
      );
      act(() => {
        screen.getByRole('button', { name: 'Show' }).click();
      });
      act(() => {
        vi.advanceTimersByTime(TOAST_DURATION_MS * 5);
      });
      expect(screen.getByRole('alert').textContent).toContain('Saved');
    } finally {
      vi.useRealTimers();
    }
  });

  it('pauses while hovered and can be dismissed', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
      render(
        <ToastProvider>
          <Trigger />
        </ToastProvider>,
      );
      await user.click(screen.getByRole('button', { name: 'Show' }));
      const item = screen.getByText('Saved').closest('li');
      expect(item).not.toBeNull();
      await user.hover(item as HTMLElement);
      act(() => {
        vi.advanceTimersByTime(TOAST_DURATION_MS * 3);
      });
      expect(screen.getByText('Saved')).toBeTruthy();
      await user.click(screen.getByRole('button', { name: 'Dismiss' }));
      expect(screen.queryByText('Saved')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('useToast needs a provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/);
    spy.mockRestore();
  });
});

describe('Table', () => {
  interface Row {
    id: string;
    name: string;
    count: number;
  }
  const columns = [
    { key: 'name', header: 'Name', render: (r: Row) => r.name },
    { key: 'count', header: 'Count', numeric: true, render: (r: Row) => r.count },
  ];

  it('is a named table with column headers and rows', () => {
    render(
      <Table
        caption="Entities"
        columns={columns}
        rows={[{ id: '1', name: 'Plant', count: 4 }]}
        rowKey={(r) => r.id}
        emptyMessage="None"
      />,
    );
    expect(screen.getByRole('table', { name: 'Entities' })).toBeTruthy();
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Name',
      'Count',
    ]);
    expect(screen.getByRole('cell', { name: 'Plant' })).toBeTruthy();
  });

  it('shows the empty message in one row', () => {
    render(
      <Table
        caption="Entities"
        columns={columns}
        rows={[]}
        rowKey={(r: Row) => r.id}
        emptyMessage="Nothing here."
      />,
    );
    expect(screen.getByRole('cell', { name: 'Nothing here.' }).getAttribute('colspan')).toBe('2');
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <Table
        caption="Entities"
        columns={columns}
        rows={[{ id: '1', name: 'Plant', count: 4 }]}
        rowKey={(r) => r.id}
        emptyMessage="None"
      />,
    );
    await noViolations(container);
  });
});
