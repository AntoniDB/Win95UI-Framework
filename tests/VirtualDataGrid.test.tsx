import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataGrid, Dialog, VirtualDataGrid } from '../src';
import type { DataGridColumn, VirtualDataGridProps } from '../src';

interface Row { id: number; name: string | null; ok?: boolean }
const columns: DataGridColumn<Row>[] = [
  { key: 'id', header: 'Id', accessor: (r) => r.id },
  { key: 'name', header: 'Name', accessor: (r) => r.name },
];
const data: Row[] = [{ id: 2, name: 'bo' }, { id: 1, name: null }, { id: 3, name: 'al' }];

// jsdom has no layout: a 222px tall grid (10 rows of 22) is enough for the visible range
beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(220);
});
afterEach(() => vi.restoreAllMocks());

const setup = (props: Partial<VirtualDataGridProps<Row>> = {}) => {
  const ui = (extra: Partial<VirtualDataGridProps<Row>> = {}) => (
    <VirtualDataGrid columns={columns} rows={data} rowKey={(r) => String(r.id)} height={220} {...props} {...extra} />
  );
  const { rerender } = render(ui());
  return { user: userEvent.setup(), update: (extra: Partial<VirtualDataGridProps<Row>>) => rerender(ui(extra)) };
};
const texts = () => screen.getAllByRole('row').slice(1).map((r) => r.textContent);
const active = () => document.querySelector('[aria-selected="true"]')?.textContent;

describe('values', () => {
  for (const Grid of [DataGrid, VirtualDataGrid]) {
    it(`${Grid === DataGrid ? 'DataGrid' : 'VirtualDataGrid'} shows NULL and sorts it last`, () => {
      render(<Grid columns={columns} rows={data} rowKey={(r: Row) => String(r.id)} height={220} />);
      expect(texts()).toEqual(['2bo', '1NULL', '3al']);
      fireEvent.click(screen.getByText('Name'));
      expect(texts()).toEqual(['3al', '2bo', '1NULL']);
      fireEvent.click(screen.getByText('Name'));
      expect(texts()).toEqual(['2bo', '3al', '1NULL']);
    });
  }
  it('stays a plain table without the new props', () => {
    setup();
    expect(screen.getByRole('table').hasAttribute('tabindex')).toBe(false);
  });
});

it('controlled sort only shows the order', () => {
  const onSortChange = vi.fn();
  const { update } = setup({ sort: null, onSortChange });
  fireEvent.click(screen.getByText('Id'));
  expect(onSortChange).toHaveBeenLastCalledWith({ key: 'id', direction: 'asc' });
  update({ sort: { key: 'id', direction: 'asc' } });
  expect(texts()).toEqual(['2bo', '1NULL', '3al']);
  expect(screen.getAllByRole('columnheader')[0].getAttribute('aria-sort')).toBe('ascending');
  fireEvent.click(screen.getByText('Id'));
  expect(onSortChange).toHaveBeenLastCalledWith({ key: 'id', direction: 'desc' });
});

describe('active cell', () => {
  it('moves with the keyboard and reports it', async () => {
    const onCellSelect = vi.fn();
    const { user } = setup({ onCellSelect });
    await user.click(screen.getByText('bo'));
    expect(onCellSelect).toHaveBeenLastCalledWith({ rowKey: '2', colKey: 'name' }, data[0]);
    await user.keyboard('{ArrowDown}');
    expect(active()).toBe('NULL');
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(active()).toBe('1');
    await user.keyboard('{Control>}{End}{/Control}');
    expect(active()).toBe('al');
    expect(screen.getByRole('grid').getAttribute('aria-activedescendant')).toBe(
      document.querySelector('[aria-selected="true"]')!.id
    );
  });
  it('is controlled by selectedCell', async () => {
    const { user, update } = setup({ selectedCell: null });
    await user.click(screen.getByText('bo'));
    expect(active()).toBeUndefined();
    update({ selectedCell: { rowKey: '3', colKey: 'id' } });
    expect(active()).toBe('3');
  });
  it('opens the context menu on the cell, also from the keyboard', async () => {
    const onCellContextMenu = vi.fn((_r: Row, _c: string, e: { preventDefault(): void }) => e.preventDefault());
    const { user } = setup({ onCellContextMenu, onCellSelect: () => {} });
    fireEvent.contextMenu(screen.getByText('al'));
    expect(onCellContextMenu.mock.lastCall!.slice(0, 2)).toEqual([data[2], 'name']);
    expect(active()).toBe('al');
    screen.getByRole('grid').focus();
    await user.keyboard('{ArrowUp}');
    fireEvent.contextMenu(screen.getByRole('grid')); // what the menu key does
    expect(onCellContextMenu.mock.lastCall!.slice(0, 2)).toEqual([data[1], 'name']);
    expect(onCellContextMenu).toHaveBeenCalledTimes(2);
  });
});

describe('editing', () => {
  const editor = () => screen.queryByRole('textbox') as HTMLInputElement | null;
  const start = async (props: Partial<VirtualDataGridProps<Row>> = {}) => {
    const onCellEdit = vi.fn();
    const { user, update } = setup({ editable: true, onCellEdit, ...props });
    await user.click(screen.getByText('bo'));
    screen.getByRole('grid').focus();
    return { user, update, onCellEdit };
  };

  it('Enter edits, saves and moves down', async () => {
    const { user, onCellEdit } = await start();
    await user.keyboard('{Enter}');
    expect(editor()!.value).toBe('bo');
    await user.keyboard('bob{Enter}');
    expect(onCellEdit.mock.calls).toEqual([[data[0], 'name', 'bob']]);
    expect(editor()).toBeNull();
    expect(active()).toBe('NULL');
    expect(document.activeElement).toBe(screen.getByRole('grid'));
  });
  it('typing replaces the content; Tab saves and goes on to the next row', async () => {
    const { user, onCellEdit } = await start();
    await user.keyboard('x');
    expect(editor()).toBeTruthy();
    fireEvent.change(editor()!, { target: { value: 'xy' } });
    await user.keyboard('{Tab}');
    expect(onCellEdit.mock.calls).toEqual([[data[0], 'name', 'xy']]);
    expect(active()).toBe('1');
  });
  it('Escape discards and does not close a surrounding dialog', async () => {
    const onClose = vi.fn();
    const onCellEdit = vi.fn();
    const user = userEvent.setup();
    render(
      <Dialog open title="d" onClose={onClose}>
        <VirtualDataGrid columns={columns} rows={data} rowKey={(r) => String(r.id)} height={220} editable onCellEdit={onCellEdit} />
      </Dialog>
    );
    await user.dblClick(screen.getByText('bo'));
    await user.keyboard('zzz{Escape}');
    expect(editor()).toBeNull();
    expect(onCellEdit).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
  it('tells NULL and empty text apart', async () => {
    const { user, onCellEdit } = await start();
    await user.keyboard('{F2}{Control>}0{/Control}');
    expect(onCellEdit).toHaveBeenLastCalledWith(data[0], 'name', null);
    await user.keyboard('{F2}{Backspace}{Enter}');
    expect(onCellEdit).toHaveBeenLastCalledWith(data[0], 'name', '');
    onCellEdit.mockClear();
    expect(active()).toBe('NULL');
    await user.keyboard('{Control>}0{/Control}'); // already NULL
    await user.keyboard('{F2}{Enter}'); // looked, but did not touch it
    expect(onCellEdit).not.toHaveBeenCalled();
  });
  it('saves when the focus leaves, once, and only if it changed', async () => {
    const { user, onCellEdit } = await start();
    await user.keyboard('{F2}{End}!');
    await user.click(screen.getByText('al'));
    expect(onCellEdit.mock.calls).toEqual([[data[0], 'name', 'bo!']]);
    await user.dblClick(screen.getByText('al'));
    await user.keyboard('al');
    fireEvent.blur(editor()!);
    expect(onCellEdit).toHaveBeenCalledTimes(1);
  });
  it('respects editable and deleted cells', async () => {
    const { user } = await start({
      editable: (_r, key) => key === 'name',
      cellState: (r) => (r.id === 3 ? 'deleted' : r.id === 2 ? 'modified' : null),
    });
    expect(screen.getByText('bo').closest('td')!.dataset.state).toBe('modified');
    await user.dblClick(screen.getByText('al'));
    expect(editor()).toBeNull();
    await user.dblClick(screen.getByText('2'));
    expect(editor()).toBeNull();
    await user.dblClick(screen.getByText('bo'));
    expect(editor()).toBeTruthy();
  });
  it('drops the edit if its row disappears', async () => {
    const { user, update, onCellEdit } = await start();
    await user.keyboard('{F2}{End}!');
    update({ rows: data.slice(1) });
    expect(editor()).toBeNull();
    expect(onCellEdit).not.toHaveBeenCalled();
  });
});

describe('onEndReached', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i, name: 'n' }));
  it('fires once per number of rows', () => {
    const onEndReached = vi.fn();
    const { update } = setup({ rows: many(15), onEndReached });
    expect(onEndReached).toHaveBeenCalledTimes(1);
    update({ rows: many(15), onEndReached });
    expect(onEndReached).toHaveBeenCalledTimes(1);
    update({ rows: many(25), onEndReached });
    expect(onEndReached).toHaveBeenCalledTimes(2);
    update({ rows: many(500), onEndReached });
    expect(onEndReached).toHaveBeenCalledTimes(2);
  });
  it('does not fire without rows', () => {
    const onEndReached = vi.fn();
    setup({ rows: [], onEndReached });
    expect(onEndReached).not.toHaveBeenCalled();
  });
});

it('resizes a column without sorting it, and a new width prop wins', () => {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(120);
  const onColumnResize = vi.fn();
  const { update } = setup({ resizableColumns: true, onColumnResize });
  const head = screen.getAllByRole('columnheader')[0];
  const handle = head.querySelector('.w95-vdatagrid__resizer')!;
  const width = () => document.querySelector('col')!.style.width;
  fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 100 });
  fireEvent.pointerMove(handle, { pointerId: 1, clientX: 130 });
  expect(width()).toBe('150px');
  expect(onColumnResize).not.toHaveBeenCalled();
  fireEvent.pointerUp(handle, { pointerId: 1, clientX: 130 });
  fireEvent.click(handle);
  expect(onColumnResize.mock.calls).toEqual([['id', 150]]);
  expect(head.hasAttribute('aria-sort')).toBe(false);
  update({ columns: [{ ...columns[0], width: 80 }, columns[1]] });
  expect(width()).toBe('80px');
});
