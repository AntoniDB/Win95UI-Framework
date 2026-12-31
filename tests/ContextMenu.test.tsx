import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextMenu, Dialog, MenuBar, ThemeProvider } from '../src';
import type { MenuEntry } from '../src';

const items: MenuEntry[] = [
  { id: 'copy', label: 'Copy' },
  { id: 'no', label: 'Disabled', disabled: true },
  { id: 'sep', separator: true },
  { id: 'more', label: 'More', items: [{ id: 'a', label: 'Sub A' }, { id: 'b', label: 'Sub B' }] },
];
const focused = () => document.activeElement?.textContent ?? '';

function Demo({ onSelect }: { onSelect?: (id: string) => void }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  return (
    <ThemeProvider>
      <button onContextMenu={(e) => { e.preventDefault(); setAt({ x: e.clientX, y: e.clientY }); }}>target</button>
      <p>outside</p>
      <ContextMenu open={!!at} x={at?.x ?? 0} y={at?.y ?? 0} items={items} onSelect={onSelect} onClose={() => setAt(null)} />
    </ThemeProvider>
  );
}
const open = () => {
  screen.getByText('target').focus();
  fireEvent.contextMenu(screen.getByText('target'), { clientX: 30, clientY: 40 });
};

afterEach(() => vi.restoreAllMocks());

describe('ContextMenu', () => {
  it('opens in the theme root, at the pointer', () => {
    render(<Demo />);
    open();
    const root = screen.getByRole('menu').parentElement!;
    expect(root.parentElement!.className).toBe('w95-root');
    expect([root.style.left, root.style.top]).toEqual(['30px', '40px']);
  });
  it('works without a ThemeProvider', () => {
    render(<ContextMenu open x={0} y={0} items={items} />);
    expect(screen.getByText('Copy').closest('.w95-root')!.parentElement).toBe(document.body);
  });
  it('stays on screen', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 100));
    render(<ContextMenu open x={window.innerWidth - 10} y={window.innerHeight - 10} items={items} />);
    const root = screen.getByRole('menu').parentElement!;
    expect(root.style.left).toBe(`${window.innerWidth - 210}px`);
    expect(root.style.top).toBe(`${window.innerHeight - 110}px`);
  });
  it('is used with the keyboard, submenus included', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Demo onSelect={onSelect} />);
    open();
    await user.keyboard('{ArrowDown}');
    expect(focused()).toBe('Copy');
    await user.keyboard('{ArrowDown}'); // skips the disabled item and the separator
    expect(focused()).toContain('More');
    await user.keyboard('{ArrowRight}');
    expect(focused()).toBe('Sub A');
    await user.keyboard('{ArrowUp}');
    expect(focused()).toBe('Sub B');
    await user.keyboard('{ArrowLeft}');
    expect(screen.queryByText('Sub A')).toBeNull();
    expect(focused()).toContain('More');
    await user.keyboard('{ArrowRight}{Enter}');
    expect(onSelect.mock.calls).toEqual([['a']]);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(focused()).toBe('target');
  });
  it('closes on Escape, Tab, resize and an outside press', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    for (const close of [
      () => user.keyboard('{Escape}'),
      () => user.keyboard('{Tab}'),
      () => fireEvent(window, new Event('resize')),
      () => user.click(screen.getByText('outside')),
    ]) {
      open();
      expect(screen.queryByRole('menu')).toBeTruthy();
      await close();
      expect(screen.queryByRole('menu')).toBeNull();
    }
  });
  it('Escape does not reach the dialog below', async () => {
    const user = userEvent.setup();
    const onDialogClose = vi.fn();
    const onClose = vi.fn();
    const ui = (open: boolean) => (
      <Dialog open title="d" onClose={onDialogClose}><ContextMenu open={open} x={0} y={0} items={items} onClose={onClose} /></Dialog>
    );
    const { rerender } = render(ui(false));
    rerender(ui(true));
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDialogClose).not.toHaveBeenCalled();
  });
});

it('MenuBar: arrow down enters the menu', async () => {
  const user = userEvent.setup();
  render(<MenuBar menus={[{ id: 'f', label: 'File', items }]} />);
  await user.tab();
  await user.keyboard('{ArrowDown}');
  expect(focused()).toBe('Copy');
  await user.keyboard('{Escape}');
  expect(focused()).toBe('File');
  await user.click(screen.getByText('File'));
  await user.keyboard('{ArrowDown}');
  expect(focused()).toBe('Copy');
});
