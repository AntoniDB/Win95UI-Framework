import { forwardRef, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ForwardedRef, KeyboardEvent, MouseEvent, PointerEvent, ReactElement } from 'react';
import { flushSync } from 'react-dom';
import { cx } from '../../utils';
import { startPointerDrag } from '../../internal/pointerDrag';
import { useIsoLayoutEffect } from '../../internal/useIsoLayoutEffect';
import { useMergedRef } from '../../internal/useMergedRef';
import { renderCell, sortRows } from '../DataGrid/cells';
import { dataGridClasses as dg } from '../DataGrid/DataGrid.styles';
import type { CellValue, DataGridColumn } from '../DataGrid/DataGrid.types';
import { readCells, writeCells } from './clipboard';
import { virtualDataGridClasses as c } from './VirtualDataGrid.styles';
import type { CellChange, GridCell, GridSort, VirtualDataGridProps } from './VirtualDataGrid.types';

const DEFAULT_COLUMN = 120;
const MIN_COLUMN = 24;
/** extra columns rendered at each side of the visible ones */
const COLUMN_OVERSCAN = 3;
/** padding of the frame around the table */
const FRAME = 2;

/** A block goes from its anchor to the active cell. */
interface Span {
  anchor: GridCell;
  /** the block is over once the active cell is another one, whoever changed it... */
  active: GridCell;
  /** ...or once the rows change their order */
  order: string;
}

const sameCell = (a: GridCell | null | undefined, b: GridCell | null | undefined) =>
  a?.rowKey === b?.rowKey && a?.colKey === b?.colKey;

/** Whether saving `value`, as typed, would leave the cell as it is. */
const sameValue = (old: CellValue, value: string | null) =>
  old === null || old === undefined || value === null ? old === value : String(old) === value;

interface Editing extends GridCell {
  /** text the editor starts with */
  initial: string;
  /** whether the value was null when the edit started */
  wasNull: boolean;
  /** select the text (F2, Enter, double click) or not (the user is already typing) */
  selectAll: boolean;
}

function CellEditor({
  editing,
  height,
  label,
  onDraft,
  onKeyDown,
  onBlur,
}: {
  editing: Editing;
  height: number;
  label: string;
  onDraft: (text: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  onBlur: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  useIsoLayoutEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
    if (editing.selectAll) inputRef.current?.select();
  }, []);
  return (
    <input
      ref={inputRef}
      className={c.editor}
      style={{ height }}
      aria-label={label}
      defaultValue={editing.initial}
      placeholder={editing.wasNull ? 'NULL' : undefined}
      onChange={(e) => onDraft(e.target.value)}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      // the browser's own menu here: paste, spelling...
      onContextMenu={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    />
  );
}

/** Keys that write something, including dead keys, IMEs and AltGr combinations. */
function isTyping(e: KeyboardEvent): boolean {
  if (e.key === 'Dead' || e.key === 'Process') return true;
  return e.key.length === 1 && (e.getModifierState('AltGraph') || !(e.ctrlKey || e.metaKey || e.altKey));
}

function VirtualDataGridInner<Row>(
  {
    columns,
    rows,
    rowKey,
    onRowClick,
    selectedKey,
    height,
    rowHeight = 22,
    overscan = 8,
    resizableColumns = false,
    onColumnResize,
    selectedCell,
    onCellSelect,
    rangeSelection = false,
    onRangeSelect,
    editable = false,
    onCellEdit,
    onCellsEdit,
    cellState,
    sort: sortProp,
    onSortChange,
    onEndReached,
    endReachedThreshold = 20,
    onCellContextMenu,
    className,
    style,
    onKeyDown,
    onContextMenu,
    ...rest
  }: VirtualDataGridProps<Row>,
  ref: ForwardedRef<HTMLTableElement>
) {
  const [internalSort, setInternalSort] = useState<GridSort | null>(null);
  const [internalCell, setInternalCell] = useState<GridCell | null>(null);
  const [span, setSpan] = useState<Span | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  // widths set by dragging; `base` is the width prop they replace, so a new prop wins over them
  const [dragged, setDragged] = useState<Record<string, { width: number; base: number | string | undefined }>>({});
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [headHeight, setHeadHeight] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLTableSectionElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const setTable = useMergedRef(ref, tableRef);
  const frame = useRef<number | null>(null);
  const baseId = useId();

  /* ---------- order ---------- */

  const sort = sortProp !== undefined ? sortProp : internalSort;
  const sorted = useMemo(() => {
    if (sortProp !== undefined || !internalSort) return rows;
    const col = columns.find((x) => x.key === internalSort.key);
    return col ? sortRows(rows, col, internalSort.direction) : rows;
  }, [rows, columns, sortProp, internalSort]);

  const toggleSort = (key: string) => {
    const next: GridSort = { key, direction: sort?.key === key && sort.direction === 'asc' ? 'desc' : 'asc' };
    if (sortProp === undefined) setInternalSort(next);
    onSortChange?.(next);
  };

  /* ---------- visible range ---------- */

  // track viewport and header size so the visible range stays correct on resize
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const measure = () => {
      setViewportHeight(wrap.clientHeight);
      setViewportWidth(wrap.clientWidth);
      setHeadHeight(headRef.current?.offsetHeight ?? 0);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    if (headRef.current) observer.observe(headRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    []
  );

  const syncScroll = () => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    setScrollTop(wrap.scrollTop);
    setScrollLeft(wrap.scrollLeft);
  };

  const handleScroll = () => {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      syncScroll();
    });
  };

  const total = sorted.length;
  const bodyTop = Math.max(0, scrollTop - headHeight);
  const bodyHeight = Math.max(0, viewportHeight - headHeight);
  const start = Math.min(total, Math.max(0, Math.floor(bodyTop / rowHeight) - overscan));
  const lastVisible = Math.ceil((bodyTop + bodyHeight) / rowHeight);
  const end = Math.min(total, lastVisible + overscan);
  const visible = sorted.slice(start, end);

  const nearEnd = viewportHeight > 0 && total > 0 && lastVisible >= total - endReachedThreshold;
  const notifiedAt = useRef(-1);
  const latestEndReached = useRef(onEndReached);
  useEffect(() => {
    latestEndReached.current = onEndReached;
  });
  useEffect(() => {
    if (!nearEnd) notifiedAt.current = -1; // coming back retries, e.g. after a failed load
    else if (notifiedAt.current !== total) {
      notifiedAt.current = total;
      latestEndReached.current?.();
    }
  }, [nearEnd, total]);

  /* ---------- columns ---------- */

  const widthOf = (col: DataGridColumn<Row>) => {
    const own = dragged[col.key];
    if (own && own.base === col.width) return own.width;
    return col.width ?? (resizableColumns ? DEFAULT_COLUMN : undefined);
  };
  const widths = columns.map(widthOf);
  // with every width known the table takes exactly that, so resizing one column leaves the others alone
  const known = widths.every((w) => typeof w === 'number') ? (widths as number[]) : null;
  const sum = known ? known.reduce((a, b) => a + b, 0) : 0;
  // columns are only left out when they do not fit; otherwise they may stretch to fill the grid
  const virtualColumns = viewportWidth > 0 && sum > viewportWidth;
  const tableWidth = known && (resizableColumns || virtualColumns) ? sum : undefined;
  /** left side of each column, when it can be known without asking the browser */
  const lefts: number[] | null = known && tableWidth !== undefined ? [] : null;
  if (lefts) known!.reduce((x, w) => (lefts.push(x), x + w), 0);

  let firstCol = 0;
  let endCol = columns.length;
  if (virtualColumns && lefts) {
    const right = scrollLeft + viewportWidth;
    const from = lefts.findIndex((x, i) => x + known![i] > scrollLeft);
    const to = lefts.findIndex((x) => x >= right);
    firstCol = Math.max(0, (from < 0 ? columns.length : from) - COLUMN_OVERSCAN);
    endCol = Math.min(columns.length, (to < 0 ? columns.length : to) + COLUMN_OVERSCAN);
  }
  const shown = columns.slice(firstCol, endCol);
  const gapLeft = virtualColumns && firstCol > 0 ? lefts![firstCol] : 0;
  const gapRight = virtualColumns && endCol < columns.length ? sum - lefts![endCol] : 0;
  const renderedCols = shown.length + (gapLeft ? 1 : 0) + (gapRight ? 1 : 0);

  const headCells = () => Array.from(headRef.current?.querySelectorAll<HTMLElement>('th') ?? []);

  const startResize = (index: number) => (e: PointerEvent<HTMLSpanElement>) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const measured = lefts ? known! : headCells().map((th) => th.offsetWidth);
    const col = columns[index];
    let width = measured[index];
    startPointerDrag(e, {
      onMove: (dx) => {
        width = Math.max(MIN_COLUMN, measured[index] + dx);
        // freeze the others at their current size: some may be flexible until now
        setDragged(
          Object.fromEntries(
            columns.map((x, i) => [x.key, { width: i === index ? width : measured[i], base: x.width }])
          )
        );
      },
      onEnd: (moved) => {
        if (moved) onColumnResize?.(col.key, width);
      },
    });
  };

  /* ---------- active cell ---------- */

  const cellMode = selectedCell !== undefined || !!onCellSelect || !!editable || rangeSelection;
  const active = selectedCell !== undefined ? selectedCell : internalCell;

  const order = sort ? `${sort.direction} ${sort.key}` : '';
  const anchor = rangeSelection && span && span.order === order && sameCell(span.active, active) ? span.anchor : active;

  /** `extend`: keeps the anchor and selects up to this cell */
  const select = (row: Row, colKey: string, extend = false) => {
    if (!cellMode) return;
    const cell = { rowKey: rowKey(row), colKey };
    setSpan(rangeSelection && extend && anchor ? { anchor, active: cell, order } : null);
    if (sameCell(active, cell)) return;
    if (selectedCell === undefined) setInternalCell(cell);
    onCellSelect?.(cell, row);
  };

  const scrollToCell = (rowIndex: number, colIndex: number) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const top = rowIndex * rowHeight;
    const bottom = top + rowHeight + headHeight + FRAME * 2;
    if (top < wrap.scrollTop) wrap.scrollTop = top;
    else if (bottom > wrap.scrollTop + wrap.clientHeight) wrap.scrollTop = bottom - wrap.clientHeight;
    const head = lefts ? undefined : headCells()[colIndex];
    const left = lefts ? lefts[colIndex] : head?.offsetLeft ?? 0;
    const right = left + (lefts ? known![colIndex] : head?.offsetWidth ?? 0) + FRAME * 2;
    if (left < wrap.scrollLeft) wrap.scrollLeft = left;
    else if (right > wrap.scrollLeft + wrap.clientWidth) wrap.scrollLeft = Math.min(left, right - wrap.clientWidth);
  };

  const moveTo = (rowIndex: number, colIndex: number, extend = false) => {
    if (!total || !columns.length) return;
    const r = Math.min(total - 1, Math.max(0, rowIndex));
    const col = Math.min(columns.length - 1, Math.max(0, colIndex));
    select(sorted[r], columns[col].key, extend);
    scrollToCell(r, col);
  };

  const indexesOf = (cell: GridCell | null) => ({
    row: cell ? sorted.findIndex((r) => rowKey(r) === cell.rowKey) : -1,
    col: cell ? columns.findIndex((x) => x.key === cell.colKey) : -1,
  });

  /* ---------- block of cells ---------- */

  // looking for a row among many takes a while: only when it can have changed
  const anchorRow = anchor?.rowKey;
  const activeRow = active?.rowKey;
  const [rowA, rowB] = useMemo(() => {
    if (!rangeSelection || activeRow === undefined) return [-1, -1];
    const a = sorted.findIndex((r) => rowKey(r) === activeRow);
    return [a, anchorRow === activeRow ? a : sorted.findIndex((r) => rowKey(r) === anchorRow)];
  }, [rangeSelection, sorted, anchorRow, activeRow]);
  const colA = rangeSelection && active ? columns.findIndex((x) => x.key === active.colKey) : -1;
  const colB = rangeSelection && anchor ? columns.findIndex((x) => x.key === anchor.colKey) : -1;
  const range =
    Math.min(rowA, rowB, colA, colB) < 0
      ? null
      : {
          top: Math.min(rowA, rowB),
          bottom: Math.max(rowA, rowB),
          left: Math.min(colA, colB),
          right: Math.max(colA, colB),
        };
  const isBlock = range !== null && (range.top < range.bottom || range.left < range.right);
  const inRange = (row: number, col: number) =>
    range !== null && row >= range.top && row <= range.bottom && col >= range.left && col <= range.right;

  const corners = range && [
    { rowKey: rowKey(sorted[range.top]), colKey: columns[range.left].key },
    { rowKey: rowKey(sorted[range.bottom]), colKey: columns[range.right].key },
  ];
  const rangeId = corners ? JSON.stringify(corners) : '';
  const notifiedRange = useRef('');
  useEffect(() => {
    if (notifiedRange.current === rangeId) return;
    notifiedRange.current = rangeId;
    onRangeSelect?.(
      range && corners
        ? {
            from: corners[0],
            to: corners[1],
            rows: sorted.slice(range.top, range.bottom + 1),
            colKeys: columns.slice(range.left, range.right + 1).map((x) => x.key),
          }
        : null
    );
  });

  /** the cell under a point of the screen, or the closest one in view */
  const cellAt = (x: number, y: number) => {
    const wrap = wrapRef.current!;
    const box = wrap.getBoundingClientRect();
    const inX = Math.min(wrap.clientWidth - 1, Math.max(0, x - box.left)) + wrap.scrollLeft - FRAME;
    const inY = Math.min(wrap.clientHeight - 1, Math.max(headHeight + FRAME, y - box.top)) + wrap.scrollTop;
    const starts = lefts ?? headCells().map((th) => th.offsetLeft);
    let col = starts.length - 1;
    while (col > 0 && starts[col] > inX) col--;
    return { row: Math.min(total - 1, Math.max(0, Math.floor((inY - FRAME - headHeight) / rowHeight))), col };
  };

  const extendTo = (row: number, col: number) => {
    if (row !== rowA || col !== colA) select(sorted[row], columns[col].key, true);
  };

  // a drag lasts many renders (more rows can even arrive meanwhile): always the latest functions
  const live = useRef({ cellAt, extendTo });
  useIsoLayoutEffect(() => {
    live.current = { cellAt, extendTo };
  });
  const rangeDragged = useRef(false);
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDrag.current?.(), []);

  const startRange = (row: Row, colKey: string) => (e: PointerEvent<HTMLTableCellElement>) => {
    rangeDragged.current = false;
    // a finger scrolls; Ctrl+click is the right button on a Mac; and the content may have its own controls
    if (e.button !== 0 || e.ctrlKey || e.pointerType === 'touch') return;
    if ((e.target as Element).closest('input, textarea, select, button, a')) return;
    // cells cannot be selected as text, so old selections elsewhere would stay, and be what Ctrl+C copies
    window.getSelection()?.removeAllRanges();
    select(row, colKey, e.shiftKey);

    let point: { x: number; y: number } | null = null;
    let timer = 0;
    const follow = () => {
      const wrap = wrapRef.current;
      if (!wrap || !point) return;
      const box = wrap.getBoundingClientRect();
      // out of the grid it scrolls, faster the further away
      const beyond = (at: number, start: number, end: number) =>
        Math.max(-60, Math.min(60, (at < start ? at - start : Math.max(0, at - end)) / 2));
      const dx = beyond(point.x, box.left, box.left + wrap.clientWidth);
      const dy = beyond(point.y, box.top + headHeight, box.top + wrap.clientHeight);
      if (dx) wrap.scrollLeft += dx;
      if (dy) wrap.scrollTop += dy;
      const cell = live.current.cellAt(point.x, point.y);
      live.current.extendTo(cell.row, cell.col);
      timer = dx || dy ? requestAnimationFrame(follow) : 0;
    };
    const stop = () => {
      cancelAnimationFrame(timer);
      point = null;
      stopDrag.current = null;
    };
    stopDrag.current = stop;
    startPointerDrag(
      e,
      {
        onMove: (_dx, _dy, event) => {
          if (stopDrag.current !== stop) return;
          point = { x: event.clientX, y: event.clientY };
          rangeDragged.current = true;
          if (!timer) follow();
        },
        onEnd: stop,
      },
      { capture: false }
    );
  };

  /* ---------- editing ---------- */

  const editingRef = useRef<Editing | null>(null);
  const draft = useRef<string | null>(null); // null: untouched

  const canEdit = (row: Row, colKey: string) =>
    cellState?.(row, colKey) !== 'deleted' && (typeof editable === 'function' ? editable(row, colKey) : editable);

  const startEdit = (row: Row, col: DataGridColumn<Row>, typing = false) => {
    if (!canEdit(row, col.key)) return;
    const value = col.accessor(row);
    const next: Editing = {
      rowKey: rowKey(row),
      colKey: col.key,
      initial: typing || value === null || value === undefined ? '' : String(value),
      wasNull: value === null,
      selectAll: !typing,
    };
    select(row, col.key);
    editingRef.current = next;
    draft.current = null;
    setEditing(next);
  };

  /** Ends the edit. `value`: what to save, or undefined to discard. */
  const finishEdit = (value: string | null | undefined) => {
    const cell = editingRef.current;
    if (!cell) return; // already finished: removing the editor blurs it
    editingRef.current = null;
    setEditing(null);
    if (value !== undefined) save(cell, value);
  };

  const save = (cell: GridCell, value: string | null) => {
    const { row, col } = indexesOf(cell);
    if (row < 0 || col < 0) return; // the row is gone
    if (!sameValue(columns[col].accessor(sorted[row]), value)) onCellEdit?.(sorted[row], cell.colKey, value);
  };

  const pending = () => (draft.current === null ? undefined : draft.current);

  // scrolling the cell out of view removes the editor: keep what was typed
  const editingVisible =
    !editing || (visible.some((r) => rowKey(r) === editing.rowKey) && shown.some((x) => x.key === editing.colKey));
  useEffect(() => {
    if (!editingVisible) finishEdit(pending());
  });

  const focusGrid = () => tableRef.current?.focus({ preventScroll: true });

  const onEditorKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.nativeEvent.isComposing) return;
    const { row, col } = indexesOf(editingRef.current);
    if (e.key === 'Escape') finishEdit(undefined);
    else if (e.key === '0' && (e.ctrlKey || e.metaKey)) finishEdit(null);
    else if (e.key === 'Enter' || e.key === 'Tab') finishEdit(pending());
    else return;
    // also marks Escape as used, so a Dialog around the grid stays open
    e.preventDefault();
    focusGrid();
    if (e.key === 'Enter') moveTo(row + 1, col);
    if (e.key === 'Tab') moveBy(row, col, e.shiftKey ? -1 : 1);
  };

  /** next or previous cell, going on to the neighbouring row */
  const moveBy = (row: number, col: number, step: 1 | -1) => {
    const n = row * columns.length + col + step;
    if (n >= 0 && n < total * columns.length) moveTo(Math.floor(n / columns.length), n % columns.length);
  };

  /* ---------- several cells at once ---------- */

  /** the selected block, or else the active cell */
  const currentBlock = () => {
    if (range) return range;
    const { row, col } = indexesOf(active ?? null);
    return row < 0 || col < 0 ? null : { top: row, bottom: row, left: col, right: col };
  };

  /** Writes a table of values from a cell on: into the rows that exist, and the rest apart. */
  const writeCellsFrom = (top: number, left: number, values: Array<Array<string | null>>) => {
    const changes: CellChange<Row>[] = [];
    const extraRows: Record<string, string | null>[] = [];
    values.forEach((line, i) => {
      const row = sorted[top + i];
      const cells = line.slice(0, columns.length - left).map((value, j) => ({ col: columns[left + j], value }));
      if (top + i >= total) {
        extraRows.push(Object.fromEntries(cells.map(({ col, value }) => [col.key, value])));
        return;
      }
      for (const { col, value } of cells) {
        if (canEdit(row, col.key) && !sameValue(col.accessor(row), value)) changes.push({ row, colKey: col.key, value });
      }
    });
    if (changes.length || extraRows.length) onCellsEdit?.(changes, extraRows);
  };

  const fill = (block: NonNullable<typeof range>, value: string | null) => {
    const line = Array<string | null>(block.right - block.left + 1).fill(value);
    writeCellsFrom(block.top, block.left, Array(block.bottom - block.top + 1).fill(line));
  };

  /** the block to copy, unless the user is copying something else */
  const blockToCopy = () => {
    const table = tableRef.current;
    if (!cellMode || !table || (table.getRootNode() as Document).activeElement !== table) return null;
    const text = window.getSelection();
    return text && !text.isCollapsed ? null : currentBlock();
  };

  const copy = (e: ClipboardEvent) => {
    const block = blockToCopy();
    if (!block || !e.clipboardData) return;
    e.preventDefault();
    writeCells(
      e.clipboardData,
      sorted.slice(block.top, block.bottom + 1),
      columns.slice(block.left, block.right + 1)
    );
  };

  const canPaste = () => {
    const table = tableRef.current;
    return !!onCellsEdit && !!editable && !!table && (table.getRootNode() as Document).activeElement === table;
  };

  const paste = (e: ClipboardEvent) => {
    const block = canPaste() ? currentBlock() : null;
    const values = block && e.clipboardData ? readCells(e.clipboardData) : [];
    if (!block || !values.length) return;
    e.preventDefault();
    if (values.length === 1 && values[0].length === 1) {
      fill(block, values[0][0]);
      return;
    }
    writeCellsFrom(block.top, block.left, values);
    // leave selected what was pasted
    if (!rangeSelection) return;
    const bottom = Math.min(total, block.top + values.length) - 1;
    const right = Math.min(columns.length, block.left + Math.max(...values.map((line) => line.length))) - 1;
    selectBlock(block.top, block.left, bottom, right);
  };

  /** the active cell goes to the first corner */
  const selectBlock = (top: number, left: number, bottom: number, right: number) => {
    const first = { rowKey: rowKey(sorted[top]), colKey: columns[left].key };
    select(sorted[top], columns[left].key);
    setSpan({ anchor: { rowKey: rowKey(sorted[bottom]), colKey: columns[right].key }, active: first, order });
  };

  // On the document: with nothing selected, some browsers send these events to the body.
  // Safari only sends copy and paste if the "before" ones are prevented.
  const clipboard = useRef({ copy, paste, blockToCopy, canPaste });
  useEffect(() => {
    clipboard.current = { copy, paste, blockToCopy, canPaste };
  });
  useEffect(() => {
    const doc = tableRef.current?.ownerDocument;
    if (!cellMode || !doc) return;
    const listeners: Record<string, (e: Event) => void> = {
      copy: (e) => !e.defaultPrevented && clipboard.current.copy(e as ClipboardEvent),
      paste: (e) => !e.defaultPrevented && clipboard.current.paste(e as ClipboardEvent),
      beforecopy: (e) => clipboard.current.blockToCopy() && e.preventDefault(),
      beforepaste: (e) => clipboard.current.canPaste() && e.preventDefault(),
    };
    Object.entries(listeners).forEach(([type, listener]) => doc.addEventListener(type, listener));
    return () => Object.entries(listeners).forEach(([type, listener]) => doc.removeEventListener(type, listener));
  }, [cellMode]);

  /* ---------- keyboard and context menu of the table ---------- */

  const handleKeyDown = (e: KeyboardEvent<HTMLTableElement>) => {
    onKeyDown?.(e);
    // only when the table itself has the focus, not a header or something rendered in a cell
    if (!cellMode || e.defaultPrevented || e.target !== e.currentTarget) return;
    const { row, col } = indexesOf(active ?? null);
    const has = row >= 0 && col >= 0;
    const page = Math.max(1, Math.floor(bodyHeight / rowHeight) - 1);
    const ctrl = e.ctrlKey || e.metaKey;

    const target: Record<string, [number, number]> = {
      ArrowUp: [row - 1, col],
      ArrowDown: [row + 1, col],
      ArrowLeft: [row, col - 1],
      ArrowRight: [row, col + 1],
      PageUp: [row - page, col],
      PageDown: [row + page, col],
      Home: [ctrl ? 0 : row, 0],
      End: [ctrl ? total - 1 : row, columns.length - 1],
    };
    if (target[e.key]) {
      e.preventDefault();
      if (has || (ctrl && (e.key === 'Home' || e.key === 'End'))) moveTo(...target[e.key], e.shiftKey);
      else moveTo(Math.ceil(bodyTop / rowHeight), 0);
      return;
    }
    if (rangeSelection && ctrl && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'a' && total && columns.length) {
      e.preventDefault();
      selectBlock(0, 0, total - 1, columns.length - 1);
      return;
    }
    if (!has) return;
    if (e.key === '0' && ctrl && isBlock && onCellsEdit) {
      e.preventDefault();
      fill(range, null);
    } else if (e.key === '0' && ctrl) {
      if (!canEdit(sorted[row], columns[col].key)) return;
      e.preventDefault();
      save({ rowKey: rowKey(sorted[row]), colKey: columns[col].key }, null);
    } else if (e.key === 'F2' || e.key === 'Enter') {
      e.preventDefault();
      openEditor(row, col, false);
    } else if (isTyping(e)) {
      // not prevented: the editor already has the focus when the browser handles the key,
      // so it writes there by itself. Accents, IMEs and keyboard layouts just work.
      openEditor(row, col, true);
    }
  };

  /** Edits a cell that may be scrolled out of view, with the editor focused on return. */
  const openEditor = (row: number, col: number, typing: boolean) => {
    if (!canEdit(sorted[row], columns[col].key)) return;
    scrollToCell(row, col);
    flushSync(() => {
      syncScroll();
      startEdit(sorted[row], columns[col], typing);
    });
  };

  const handleContextMenu = (e: MouseEvent<HTMLTableElement>) => {
    onContextMenu?.(e);
    // the menu key targets the focused table: send it to the active cell, with its position
    if (!onCellContextMenu || e.target !== e.currentTarget || !activeId) return;
    const cell = document.getElementById(activeId);
    if (!cell) return;
    e.preventDefault();
    const box = cell.getBoundingClientRect();
    cell.dispatchEvent(
      new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: box.left + 8, clientY: box.bottom })
    );
  };

  const cellId = (rowIndex: number, colIndex: number) => `${baseId}-${rowIndex}-${colIndex}`;
  const activeVisible = cellMode && active ? visible.findIndex((r) => rowKey(r) === active.rowKey) : -1;
  const activeCol = active ? columns.findIndex((x) => x.key === active.colKey) : -1;
  const activeId = activeVisible >= 0 && activeCol >= firstCol && activeCol < endCol ? cellId(start + activeVisible, activeCol) : undefined;

  return (
    <div
      ref={wrapRef}
      className={cx(dg.wrap, c.wrap, rangeSelection && c.ranges, className)}
      style={{ height, ...style }}
      onScroll={handleScroll}
    >
      <table
        ref={setTable}
        role={cellMode ? 'grid' : undefined}
        tabIndex={cellMode ? 0 : undefined}
        aria-activedescendant={activeId}
        className={cx(dg.table, c.table)}
        style={{ width: tableWidth }}
        aria-rowcount={total + 1}
        aria-colcount={virtualColumns ? columns.length : undefined}
        aria-multiselectable={rangeSelection || undefined}
        onKeyDown={handleKeyDown}
        onContextMenu={handleContextMenu}
        {...rest}
      >
        <colgroup>
          {gapLeft > 0 && <col style={{ width: gapLeft }} />}
          {shown.map((col, i) => (
            <col key={col.key} style={{ width: widths[firstCol + i] }} />
          ))}
          {gapRight > 0 && <col style={{ width: gapRight }} />}
        </colgroup>
        <thead ref={headRef}>
          <tr aria-rowindex={1}>
            {gapLeft > 0 && <td className={c.gap} aria-hidden="true" />}
            {shown.map((col, i) => {
              const sortable = col.sortable !== false;
              const isSorted = sort?.key === col.key;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-colindex={virtualColumns ? firstCol + i + 1 : undefined}
                  aria-sort={isSorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={cx(dg.th, resizableColumns && c.th, isSorted && dg.thPressed)}
                  tabIndex={sortable ? 0 : undefined}
                  onClick={sortable ? () => toggleSort(col.key) : undefined}
                  onKeyDown={
                    sortable
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleSort(col.key);
                          }
                        }
                      : undefined
                  }
                >
                  {col.header}
                  {isSorted && (
                    <span className={dg.sortMark} aria-hidden="true">
                      {sort.direction === 'asc' ? '▲' : '▼'}
                    </span>
                  )}
                  {resizableColumns && (
                    <span
                      className={c.resizer}
                      aria-hidden="true"
                      onPointerDown={startResize(firstCol + i)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                </th>
              );
            })}
            {gapRight > 0 && <td className={c.gap} aria-hidden="true" />}
          </tr>
        </thead>
        <tbody>
          {start > 0 && (
            <tr className={c.spacer} aria-hidden="true" style={{ height: start * rowHeight }}>
              <td colSpan={renderedCols} />
            </tr>
          )}
          {visible.map((row, i) => {
            const index = start + i;
            const key = rowKey(row);
            return (
              <tr
                key={key}
                aria-rowindex={index + 2}
                style={{ height: rowHeight }}
                className={cx(index % 2 === 1 && dg.rowAlt, selectedKey === key && dg.rowSelected)}
                onClick={onRowClick ? () => !rangeDragged.current && onRowClick(row) : undefined}
              >
                {gapLeft > 0 && <td className={c.gap} aria-hidden="true" />}
                {shown.map((col, i) => {
                  const j = firstCol + i;
                  const state = cellState?.(row, col.key);
                  const isActive = cellMode && active?.rowKey === key && active.colKey === col.key;
                  const isSelected = inRange(index, j);
                  const isEditing = editing?.rowKey === key && editing.colKey === col.key;
                  return (
                    <td
                      key={col.key}
                      id={cellMode ? cellId(index, j) : undefined}
                      aria-colindex={virtualColumns ? j + 1 : undefined}
                      aria-selected={cellMode ? isActive || isSelected : undefined}
                      data-state={state ?? undefined}
                      className={cx(
                        dg.td,
                        c.td,
                        state && `${c.td}--${state}`,
                        isBlock && isSelected && c.tdRange,
                        isActive && c.tdSelected,
                        isEditing && c.tdEditing
                      )}
                      onPointerDown={rangeSelection ? startRange(row, col.key) : undefined}
                      onClick={cellMode ? (e) => select(row, col.key, e.shiftKey) : undefined}
                      onDoubleClick={editable ? () => startEdit(row, col) : undefined}
                      onContextMenu={
                        onCellContextMenu
                          ? (e) => {
                              if (!isSelected) select(row, col.key);
                              onCellContextMenu(row, col.key, e);
                            }
                          : undefined
                      }
                    >
                      {isEditing ? (
                        <CellEditor
                          editing={editing}
                          height={rowHeight}
                          label={typeof col.header === 'string' ? col.header : col.key}
                          onDraft={(text) => {
                            draft.current = text;
                          }}
                          onKeyDown={onEditorKeyDown}
                          onBlur={() => finishEdit(pending())}
                        />
                      ) : (
                        <div className={c.cell} style={{ height: rowHeight, lineHeight: `${rowHeight}px` }}>
                          {renderCell(col, row)}
                        </div>
                      )}
                    </td>
                  );
                })}
                {gapRight > 0 && <td className={c.gap} aria-hidden="true" />}
              </tr>
            );
          })}
          {end < total && (
            <tr className={c.spacer} aria-hidden="true" style={{ height: (total - end) * rowHeight }}>
              <td colSpan={renderedCols} />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export const VirtualDataGrid = forwardRef(VirtualDataGridInner) as <Row>(
  props: VirtualDataGridProps<Row> & { ref?: ForwardedRef<HTMLTableElement> }
) => ReactElement;
