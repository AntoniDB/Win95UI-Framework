import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VirtualDataGrid } from '../src';
import type { DataGridColumn, VirtualDataGridProps } from '../src';

type Row = Record<string, string | null>;
const keys = ['a', 'b', 'c', 'd'];
const columns: DataGridColumn<Row>[] = keys.map((key) => ({ key, header: key, accessor: (r) => r[key], width: 100 }));
const data: Row[] = [1, 2, 3, 4].map((n) => ({ id: String(n), ...Object.fromEntries(keys.map((k) => [k, k + n])) }));
data[1].b = null;

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(220);
});
afterEach(() => vi.restoreAllMocks());

const setup = (props: Partial<VirtualDataGridProps<Row>> = {}) => {
  const ui = (extra: Partial<VirtualDataGridProps<Row>> = {}) => (
    <VirtualDataGrid columns={columns} rows={data} rowKey={(r) => r.id!} height={220} rangeSelection {...props} {...extra} />
  );
  const { rerender } = render(ui());
  return { user: userEvent.setup(), update: (extra: Partial<VirtualDataGridProps<Row>>) => rerender(ui(extra)) };
};
const cell = (text: string) => screen.getByText(text).closest('td')!;
const selected = () => Array.from(document.querySelectorAll('[aria-selected="true"]'), (x) => x.textContent);
const grid = () => screen.getByRole('grid');

/** jsdom has no clipboard events: a DataTransfer with what matters */
const clipboard = (content: Record<string, string> = {}) => ({
  content,
  setData: (type: string, value: string) => void (content[type] = value),
  getData: (type: string) => content[type] ?? '',
});
const send = (type: 'copy' | 'paste', data = clipboard()) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { clipboardData: data });
  fireEvent(document.activeElement!, event);
  return { data, handled: event.defaultPrevented };
};
const start = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
  await user.click(cell(text));
  grid().focus();
};

describe('range selection', () => {
  it('extends with Shift and collapses without it', async () => {
    const onRangeSelect = vi.fn();
    const { user } = setup({ onRangeSelect });
    await start(user, 'b1');
    await user.keyboard('{Shift>}{ArrowDown}{ArrowRight}{/Shift}');
    expect(selected()).toEqual(['b1', 'c1', 'NULL', 'c2']);
    expect(onRangeSelect).toHaveBeenLastCalledWith({
      from: { rowKey: '1', colKey: 'b' },
      to: { rowKey: '2', colKey: 'c' },
      rows: data.slice(0, 2),
      colKeys: ['b', 'c'],
    });
    await user.keyboard('{Shift>}{Home}{/Shift}'); // the anchor stays
    expect(selected()).toEqual(['a1', 'b1', 'a2', 'NULL']);
    await user.keyboard('{ArrowDown}');
    expect(selected()).toEqual(['a3']);
    fireEvent.click(cell('c4'), { shiftKey: true });
    expect(selected()).toEqual(['a3', 'b3', 'c3', 'a4', 'b4', 'c4']);
    await user.keyboard('{Control>}a{/Control}');
    expect(selected()).toHaveLength(16);
  });

  it('selects by dragging, and that is not a row click', () => {
    const lefts: Record<string, number> = { a: 0, b: 100, c: 200, d: 300 };
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
      return lefts[this.textContent ?? ''] ?? 0;
    });
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(500);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 500, 220));
    const onRowClick = vi.fn();
    setup({ onRowClick });
    fireEvent.pointerDown(cell('b1'), { button: 0, pointerId: 1, clientX: 110, clientY: 5 });
    fireEvent.pointerMove(document, { pointerId: 1, clientX: 210, clientY: 50 });
    fireEvent.pointerUp(document, { pointerId: 1, clientX: 210, clientY: 50 });
    fireEvent.click(cell('c3').parentElement!);
    expect(selected()).toEqual(['b1', 'c1', 'NULL', 'c2', 'b3', 'c3']);
    expect(onRowClick).not.toHaveBeenCalled();
    fireEvent.pointerMove(document, { pointerId: 1, clientX: 10, clientY: 5 }); // it is over
    expect(selected()).toHaveLength(6);
    fireEvent.pointerDown(cell('a1'), { button: 0, pointerId: 1 });
    fireEvent.pointerUp(cell('a1'), { pointerId: 1 });
    fireEvent.click(cell('a1'));
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it('a right click keeps the block only if it is inside', async () => {
    const { user } = setup({ onCellContextMenu: (_r, _c, e) => e.preventDefault() });
    await start(user, 'a1');
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
    fireEvent.contextMenu(cell('a1'));
    expect(selected()).toEqual(['a1', 'a2']);
    fireEvent.contextMenu(cell('d4'));
    expect(selected()).toEqual(['d4']);
  });

  it('ends when the order or the active cell change from outside', async () => {
    const onRangeSelect = vi.fn();
    const { user, update } = setup({ onRangeSelect });
    await start(user, 'a1');
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
    await user.click(screen.getByRole('columnheader', { name: 'b' }));
    expect(selected()).toEqual(['a2']);
    expect(onRangeSelect.mock.lastCall![0].rows).toEqual([data[1]]);
    update({ rows: [data[0]] }); // the active row is gone
    expect(onRangeSelect).toHaveBeenLastCalledWith(null);
  });

  it('works with selectedCell controlled', async () => {
    const Controlled = () => {
      const [cell, setCell] = useState<{ rowKey: string; colKey: string } | null>(null);
      return (
        <VirtualDataGrid columns={columns} rows={data} rowKey={(r) => r.id!} height={220} rangeSelection selectedCell={cell} onCellSelect={setCell} />
      );
    };
    render(<Controlled />);
    const user = userEvent.setup();
    await start(user, 'a1');
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(selected()).toEqual(['a1', 'a2']);
  });

  it('without rangeSelection Shift just moves', async () => {
    const { user } = setup({ rangeSelection: false, onCellSelect: () => {} });
    await start(user, 'a1');
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(selected()).toEqual(['a2']);
  });
});

describe('copy', () => {
  it('copies the block, telling NULL apart for other grids', async () => {
    const { user } = setup();
    await start(user, 'a1');
    await user.keyboard('{Shift>}{ArrowDown}{ArrowRight}{/Shift}');
    const { data: copied, handled } = send('copy');
    expect(handled).toBe(true);
    expect(copied.content['text/plain']).toBe('a1\tb1\na2\t\n');
    expect(Object.keys(copied.content)).toHaveLength(2);
  });
  it('copies the active cell as it is, also without ranges', async () => {
    const rows = [{ ...data[0], a: 'x\n"y"' }];
    const { user } = setup({ rangeSelection: false, onCellSelect: () => {}, rows });
    await start(user, 'b1');
    expect(send('copy').data.content).toEqual({ 'text/plain': 'b1' });
    await user.keyboard('{ArrowLeft}');
    expect(send('copy').data.content['text/plain']).toBe('x\n"y"');
  });
  it('does not touch other copies: selected text, or focus elsewhere', async () => {
    const { user } = setup();
    await start(user, 'a1');
    window.getSelection()!.selectAllChildren(cell('b1'));
    expect(send('copy').handled).toBe(false);
    window.getSelection()!.removeAllRanges();
    expect(send('copy').handled).toBe(true);
    (document.activeElement as HTMLElement).blur();
    expect(send('copy').handled).toBe(false);
  });
});

describe('paste', () => {
  const prepare = async (props: Partial<VirtualDataGridProps<Row>> = {}) => {
    const onCellsEdit = vi.fn();
    const { user } = setup({ editable: true, onCellsEdit, ...props });
    const paste = (text: string) => send('paste', clipboard({ 'text/plain': text }));
    /** 'a1=x' for each change */
    const changes = () =>
      onCellsEdit.mock.lastCall![0].map((x: { row: Row; colKey: string; value: string | null }) => `${x.colKey}${x.row.id}=${x.value}`);
    return { user, onCellsEdit, paste, changes };
  };

  it('writes a block in one call, from the active cell, and selects it', async () => {
    const { user, onCellsEdit, paste, changes } = await prepare();
    await start(user, 'a2');
    paste('x\ty\r\nz\t\r\n');
    expect(onCellsEdit).toHaveBeenCalledTimes(1);
    expect(changes()).toEqual(['a2=x', 'b2=y', 'a3=z', 'b3=']);
    expect(onCellsEdit.mock.lastCall![1]).toEqual([]);
    expect(selected()).toEqual(['a2', 'NULL', 'a3', 'b3']);
  });
  it('hands over the rows that do not fit, and drops the columns', async () => {
    const { user, onCellsEdit, paste, changes } = await prepare();
    await start(user, 'c4');
    paste('1\t2\t3\n4\t5\t6\n7\t8\t9\n');
    expect(changes()).toEqual(['c4=1', 'd4=2']);
    expect(onCellsEdit.mock.lastCall![1]).toEqual([{ c: '4', d: '5' }, { c: '7', d: '8' }]);
  });
  it('fills the block with a single value', async () => {
    const { user, paste, changes } = await prepare();
    await start(user, 'c1');
    await user.keyboard('{Shift>}{ArrowDown}{ArrowRight}{/Shift}');
    paste('x');
    expect(changes()).toEqual(['c1=x', 'd1=x', 'c2=x', 'd2=x']);
  });
  it('skips cells that cannot be edited or do not change', async () => {
    const { user, onCellsEdit, paste, changes } = await prepare({
      editable: (_r, key) => key !== 'b',
      cellState: (r) => (r.id === '2' ? 'deleted' : null),
    });
    await start(user, 'a1');
    paste('a1\tx\tx\nx\tx\tx\n');
    expect(changes()).toEqual(['c1=x']);
    await start(user, 'a1');
    paste('a1');
    expect(onCellsEdit).toHaveBeenCalledTimes(1);
  });
  it('keeps NULL between grids', async () => {
    const { user, changes } = await prepare();
    await start(user, 'a2');
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
    const { data: copied } = send('copy');
    await start(user, 'a3');
    send('paste', copied);
    expect(changes()).toEqual(['a3=a2', 'b3=null']);
  });
  it('Ctrl+0 sets the block to NULL; one cell still goes to onCellEdit', async () => {
    const onCellEdit = vi.fn();
    const { user, onCellsEdit, changes } = await prepare({ onCellEdit });
    await start(user, 'a2');
    await user.keyboard('{Control>}0{/Control}');
    expect(onCellEdit.mock.calls).toEqual([[data[1], 'a', null]]);
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}{Control>}0{/Control}');
    expect(changes()).toEqual(['a2=null']); // b2 already was
    expect(onCellsEdit).toHaveBeenCalledTimes(1);
  });
  it('is left alone without onCellsEdit, and inside the cell editor', async () => {
    const { user } = setup({ editable: true });
    await start(user, 'a1');
    expect(send('paste', clipboard({ 'text/plain': 'x' })).handled).toBe(false);
    await user.keyboard('{F2}');
    expect(document.activeElement!.tagName).toBe('INPUT');
    expect(send('copy').handled).toBe(false);
  });
});

describe('virtual columns', () => {
  const wide = Array.from({ length: 200 }, (_, i): DataGridColumn<Row> => ({ key: `k${i}`, header: `k${i}`, accessor: () => `v${i}`, width: 100 }));
  const heads = () => screen.getAllByRole('columnheader').map((x) => x.textContent);
  const wrap = () => document.querySelector<HTMLElement>('.w95-vdatagrid')!;
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(500);
  });

  it('renders only the columns in view, keeping the total width', async () => {
    setup({ columns: wide });
    expect(heads()).toEqual(wide.slice(0, 8).map((c) => c.key));
    expect(grid().getAttribute('aria-colcount')).toBe('200');
    wrap().scrollLeft = 10000;
    fireEvent.scroll(wrap());
    await screen.findByText('k100');
    expect(heads()[0]).toBe('k97');
    expect(screen.getByText('k100').getAttribute('aria-colindex')).toBe('101');
    const cols = Array.from(document.querySelectorAll('col'), (x) => parseFloat(x.style.width));
    expect(cols.reduce((a, b) => a + b)).toBe(20000);
    const cells = Array.from(document.querySelectorAll('tbody tr'), (tr) => tr.children.length);
    expect(new Set(cells)).toEqual(new Set([cols.length]));
  });
  it('the keyboard reaches the columns out of view, and what was typed is saved when they leave it', async () => {
    const onCellEdit = vi.fn();
    const { user } = setup({ columns: wide, editable: true, onCellEdit });
    await user.click(screen.getAllByText('v0')[0]);
    grid().focus();
    await user.keyboard('{End}');
    fireEvent.scroll(wrap()); // jsdom does not send it
    expect(await screen.findByText('k199')).toBeTruthy();
    expect(selected()).toEqual(['v199']);
    expect(wrap().scrollLeft).toBe(19504);
    await user.keyboard('{F2}{End}!');
    wrap().scrollLeft = 0;
    fireEvent.scroll(wrap());
    await screen.findByText('k0');
    expect(onCellEdit.mock.calls).toEqual([[data[0], 'k199', 'v199!']]);
  });
  it('resizes the right column after scrolling', async () => {
    const onColumnResize = vi.fn();
    setup({ columns: wide, resizableColumns: true, onColumnResize });
    wrap().scrollLeft = 10000;
    fireEvent.scroll(wrap());
    const handle = (await screen.findByText('k100')).querySelector('.w95-vdatagrid__resizer')!;
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 0 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 30 });
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 30 });
    expect(onColumnResize.mock.calls).toEqual([['k100', 130]]);
  });
  it('renders everything if a width is flexible, or if it all fits', () => {
    setup({ columns: [...wide.slice(0, 20), { ...wide[20], width: undefined }] });
    expect(heads()).toHaveLength(21);
  });
});
