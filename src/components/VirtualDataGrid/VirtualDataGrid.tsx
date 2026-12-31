import { forwardRef, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ForwardedRef, KeyboardEvent, MouseEvent, PointerEvent, ReactElement } from 'react';
import { flushSync } from 'react-dom';
import { cx } from '../../utils';
import { startPointerDrag } from '../../internal/pointerDrag';
import { useIsoLayoutEffect } from '../../internal/useIsoLayoutEffect';
import { useMergedRef } from '../../internal/useMergedRef';
import { renderCell, sortRows } from '../DataGrid/cells';
import { dataGridClasses as dg } from '../DataGrid/DataGrid.styles';
import type { DataGridColumn } from '../DataGrid/DataGrid.types';
import { virtualDataGridClasses as c } from './VirtualDataGrid.styles';
import type { GridCell, GridSort, VirtualDataGridProps } from './VirtualDataGrid.types';

const DEFAULT_COLUMN = 120;
const MIN_COLUMN = 24;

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
    editable = false,
    onCellEdit,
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
  const [editing, setEditing] = useState<Editing | null>(null);
  // widths set by dragging; `base` is the width prop they replace, so a new prop wins over them
  const [dragged, setDragged] = useState<Record<string, { width: number; base: number | string | undefined }>>({});
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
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

  const handleScroll = () => {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      if (wrapRef.current) setScrollTop(wrapRef.current.scrollTop);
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
  const tableWidth =
    resizableColumns && widths.every((w) => typeof w === 'number')
      ? (widths as number[]).reduce((a, b) => a + b, 0)
      : undefined;

  const startResize = (index: number) => (e: PointerEvent<HTMLSpanElement>) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const heads = Array.from(headRef.current?.querySelectorAll<HTMLElement>('th') ?? []);
    const measured = heads.map((th) => th.offsetWidth);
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

  const cellMode = selectedCell !== undefined || !!onCellSelect || !!editable;
  const active = selectedCell !== undefined ? selectedCell : internalCell;

  const select = (row: Row, colKey: string) => {
    if (!cellMode) return;
    const cell = { rowKey: rowKey(row), colKey };
    if (active?.rowKey === cell.rowKey && active.colKey === colKey) return;
    if (selectedCell === undefined) setInternalCell(cell);
    onCellSelect?.(cell, row);
  };

  const scrollToCell = (rowIndex: number, colIndex: number) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const top = rowIndex * rowHeight;
    const bottom = top + rowHeight + headHeight + 4; // 4: the frame's padding
    if (top < wrap.scrollTop) wrap.scrollTop = top;
    else if (bottom > wrap.scrollTop + wrap.clientHeight) wrap.scrollTop = bottom - wrap.clientHeight;
    const head = headRef.current?.querySelectorAll<HTMLElement>('th')[colIndex];
    if (!head) return;
    const left = head.offsetLeft;
    const right = left + head.offsetWidth;
    if (left < wrap.scrollLeft) wrap.scrollLeft = left;
    else if (right > wrap.scrollLeft + wrap.clientWidth) wrap.scrollLeft = Math.min(left, right - wrap.clientWidth);
  };

  const moveTo = (rowIndex: number, colIndex: number) => {
    if (!total || !columns.length) return;
    const r = Math.min(total - 1, Math.max(0, rowIndex));
    const col = Math.min(columns.length - 1, Math.max(0, colIndex));
    select(sorted[r], columns[col].key);
    scrollToCell(r, col);
  };

  const indexesOf = (cell: GridCell | null) => ({
    row: cell ? sorted.findIndex((r) => rowKey(r) === cell.rowKey) : -1,
    col: cell ? columns.findIndex((x) => x.key === cell.colKey) : -1,
  });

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
    const old = columns[col].accessor(sorted[row]);
    const same = old === null || old === undefined || value === null ? old === value : String(old) === value;
    if (!same) onCellEdit?.(sorted[row], cell.colKey, value);
  };

  const pending = () => (draft.current === null ? undefined : draft.current);

  // scrolling the row out of view removes the editor: keep what was typed
  const editingVisible = !editing || visible.some((r) => rowKey(r) === editing.rowKey);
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
      if (has || (ctrl && (e.key === 'Home' || e.key === 'End'))) moveTo(...target[e.key]);
      else moveTo(Math.ceil(bodyTop / rowHeight), 0);
      return;
    }
    if (!has) return;
    if (e.key === '0' && ctrl) {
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
      setScrollTop(wrapRef.current?.scrollTop ?? 0);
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
  const activeId = activeVisible >= 0 && activeCol >= 0 ? cellId(start + activeVisible, activeCol) : undefined;

  return (
    <div
      ref={wrapRef}
      className={cx(dg.wrap, c.wrap, className)}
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
        onKeyDown={handleKeyDown}
        onContextMenu={handleContextMenu}
        {...rest}
      >
        <colgroup>
          {columns.map((col, i) => (
            <col key={col.key} style={{ width: widths[i] }} />
          ))}
        </colgroup>
        <thead ref={headRef}>
          <tr aria-rowindex={1}>
            {columns.map((col, i) => {
              const sortable = col.sortable !== false;
              const isSorted = sort?.key === col.key;
              return (
                <th
                  key={col.key}
                  scope="col"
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
                      onPointerDown={startResize(i)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {start > 0 && (
            <tr className={c.spacer} aria-hidden="true" style={{ height: start * rowHeight }}>
              <td colSpan={columns.length} />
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
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((col, j) => {
                  const state = cellState?.(row, col.key);
                  const isActive = cellMode && active?.rowKey === key && active.colKey === col.key;
                  const isEditing = editing?.rowKey === key && editing.colKey === col.key;
                  return (
                    <td
                      key={col.key}
                      id={cellMode ? cellId(index, j) : undefined}
                      aria-selected={cellMode ? isActive : undefined}
                      data-state={state ?? undefined}
                      className={cx(
                        dg.td,
                        c.td,
                        state && `${c.td}--${state}`,
                        isActive && c.tdSelected,
                        isEditing && c.tdEditing
                      )}
                      onClick={cellMode ? () => select(row, col.key) : undefined}
                      onDoubleClick={editable ? () => startEdit(row, col) : undefined}
                      onContextMenu={
                        onCellContextMenu
                          ? (e) => {
                              select(row, col.key);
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
              </tr>
            );
          })}
          {end < total && (
            <tr className={c.spacer} aria-hidden="true" style={{ height: (total - end) * rowHeight }}>
              <td colSpan={columns.length} />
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
