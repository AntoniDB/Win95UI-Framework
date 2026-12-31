import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Tabs } from '../src';
import type { TabItem, TabsProps } from '../src';

const make = (...ids: string[]): TabItem[] =>
  ids.map((id) => ({ id, label: id, content: <input aria-label={`field ${id}`} />, closable: true }));

function Demo(props: Partial<TabsProps>) {
  const [tabs, setTabs] = useState(make('a', 'b', 'c'));
  return <Tabs tabs={tabs} onClose={(id) => setTabs((t) => t.filter((x) => x.id !== id))} {...props} />;
}
const selected = () => screen.getByRole('tab', { selected: true }).textContent;

describe('Tabs', () => {
  it('unmounts inactive content by default', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('tab', { name: 'b' }));
    expect(screen.queryByLabelText('field a')).toBeNull();
    expect(document.querySelectorAll('[role=tabpanel]')).toHaveLength(1);
  });
  it('keepMounted keeps the state of inactive tabs', async () => {
    const user = userEvent.setup();
    render(<Demo keepMounted />);
    await user.type(screen.getByLabelText('field a'), 'select 1');
    await user.click(screen.getByRole('tab', { name: 'b' }));
    expect((screen.getByLabelText('field a').closest('[role=tabpanel]') as HTMLElement).hidden).toBe(true);
    await user.click(screen.getByRole('tab', { name: 'a' }));
    expect((screen.getByLabelText('field a') as HTMLInputElement).value).toBe('select 1');
  });
  it('closing the active tab selects the next one and keeps focus', async () => {
    const user = userEvent.setup();
    render(<Demo defaultValue="b" />);
    await user.click(screen.getByLabelText('Close b'));
    expect(selected()).toBe('c');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'c' }));
    await user.keyboard('{Delete}');
    expect(selected()).toBe('a');
    await user.keyboard('{Delete}');
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
  });
  it('the X does not select the tab, and middle click closes too', async () => {
    const onChange = vi.fn();
    const onClose = vi.fn();
    render(<Tabs tabs={make('a', 'b')} onChange={onChange} onClose={onClose} />);
    fireEvent.click(screen.getByLabelText('Close b'));
    expect(onClose).toHaveBeenLastCalledWith('b');
    fireEvent(screen.getByRole('tab', { name: 'a' }), new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    expect(onClose).toHaveBeenLastCalledWith('a');
    expect(onChange).not.toHaveBeenCalled();
  });
  it('Delete ignores a tab that is not closable', () => {
    const onClose = vi.fn();
    render(<Tabs tabs={[{ id: 'a', label: 'a', content: null }]} onClose={onClose} />);
    fireEvent.keyDown(screen.getByRole('tab'), { key: 'Delete' });
    expect(onClose).not.toHaveBeenCalled();
  });
  it('announces dirty tabs and offers a new tab', async () => {
    const onAdd = vi.fn();
    render(<Tabs tabs={[{ id: 'a', label: 'a', content: null, dirty: true }]} onAdd={onAdd} />);
    expect(screen.getByRole('tab', { name: 'a Unsaved changes' })).toBeTruthy();
    fireEvent.click(screen.getByLabelText('New tab'));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });
});
