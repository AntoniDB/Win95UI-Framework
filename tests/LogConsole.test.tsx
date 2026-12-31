import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LogConsole } from '../src';
import type { LogEntry } from '../src';

const entries: LogEntry[] = [
  { id: '1', time: '10:00:00', level: 'info', message: 'connected' },
  {
    id: '2',
    time: new Date(2024, 0, 1, 9, 5, 3),
    level: 'error',
    message: 'syntax error',
    detail: 'near "form"',
    actions: [{ id: 'goto', label: 'Go to line' }],
  },
];

describe('LogConsole', () => {
  it('formats times and expands details', () => {
    render(<LogConsole entries={entries} />);
    expect(screen.getByText('09:05:03')).toBeTruthy();
    expect(screen.queryByText('near "form"')).toBeNull();
    fireEvent.click(screen.getByLabelText('Show details'));
    expect(screen.getByText('near "form"')).toBeTruthy();
  });
  it('reports entry and action', () => {
    const onAction = vi.fn();
    render(<LogConsole entries={entries} onAction={onAction} />);
    fireEvent.click(screen.getByText('Go to line'));
    expect(onAction).toHaveBeenCalledWith('2', 'goto');
  });
  it('filters by level or function', () => {
    const { rerender } = render(<LogConsole entries={entries} filter={['error']} />);
    expect(screen.queryByText('connected')).toBeNull();
    rerender(<LogConsole entries={entries} filter={(e) => e.id === '1'} />);
    expect(screen.getByText('connected')).toBeTruthy();
    expect(screen.queryByText('syntax error')).toBeNull();
  });
  it('shows the clear button only with onClear', () => {
    const onClear = vi.fn();
    const { rerender } = render(<LogConsole entries={entries} />);
    expect(screen.queryByText('Limpiar')).toBeNull();
    rerender(<LogConsole entries={entries} onClear={onClear} clearLabel="Limpiar" />);
    fireEvent.click(screen.getByText('Limpiar'));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
  it('follows new entries only while the user is at the bottom', () => {
    const { rerender } = render(<LogConsole entries={entries.slice(0, 1)} />);
    const list = screen.getByRole('log');
    Object.defineProperties(list, { scrollHeight: { value: 500 }, clientHeight: { value: 100 } });
    rerender(<LogConsole entries={entries} />);
    expect(list.scrollTop).toBe(500);
    list.scrollTop = 50;
    fireEvent.scroll(list);
    rerender(<LogConsole entries={[...entries, { ...entries[0], id: '3' }]} />);
    expect(list.scrollTop).toBe(50);
  });
});
