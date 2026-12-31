"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VirtualDataGrid = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const react_dom_1 = require("react-dom");
const utils_1 = require("../../utils");
const pointerDrag_1 = require("../../internal/pointerDrag");
const useIsoLayoutEffect_1 = require("../../internal/useIsoLayoutEffect");
const useMergedRef_1 = require("../../internal/useMergedRef");
const cells_1 = require("../DataGrid/cells");
const DataGrid_styles_1 = require("../DataGrid/DataGrid.styles");
const clipboard_1 = require("./clipboard");
const VirtualDataGrid_styles_1 = require("./VirtualDataGrid.styles");
const DEFAULT_COLUMN = 120;
const MIN_COLUMN = 24;
/** extra columns rendered at each side of the visible ones */
const COLUMN_OVERSCAN = 3;
/** padding of the frame around the table */
const FRAME = 2;
const sameCell = (a, b) => a?.rowKey === b?.rowKey && a?.colKey === b?.colKey;
/** Whether saving `value`, as typed, would leave the cell as it is. */
const sameValue = (old, value) => old === null || old === undefined || value === null ? old === value : String(old) === value;
function CellEditor({ editing, height, label, onDraft, onKeyDown, onBlur, }) {
    const inputRef = (0, react_1.useRef)(null);
    (0, useIsoLayoutEffect_1.useIsoLayoutEffect)(() => {
        inputRef.current?.focus({ preventScroll: true });
        if (editing.selectAll)
            inputRef.current?.select();
    }, []);
    return ((0, jsx_runtime_1.jsx)("input", { ref: inputRef, className: VirtualDataGrid_styles_1.virtualDataGridClasses.editor, style: { height }, "aria-label": label, defaultValue: editing.initial, placeholder: editing.wasNull ? 'NULL' : undefined, onChange: (e) => onDraft(e.target.value), onKeyDown: onKeyDown, onBlur: onBlur, 
        // the browser's own menu here: paste, spelling...
        onContextMenu: (e) => e.stopPropagation(), onClick: (e) => e.stopPropagation(), onDoubleClick: (e) => e.stopPropagation() }));
}
/** Keys that write something, including dead keys, IMEs and AltGr combinations. */
function isTyping(e) {
    if (e.key === 'Dead' || e.key === 'Process')
        return true;
    return e.key.length === 1 && (e.getModifierState('AltGraph') || !(e.ctrlKey || e.metaKey || e.altKey));
}
function VirtualDataGridInner({ columns, rows, rowKey, onRowClick, selectedKey, height, rowHeight = 22, overscan = 8, resizableColumns = false, onColumnResize, selectedCell, onCellSelect, rangeSelection = false, onRangeSelect, editable = false, onCellEdit, onCellsEdit, cellState, sort: sortProp, onSortChange, onEndReached, endReachedThreshold = 20, onCellContextMenu, className, style, onKeyDown, onContextMenu, ...rest }, ref) {
    const [internalSort, setInternalSort] = (0, react_1.useState)(null);
    const [internalCell, setInternalCell] = (0, react_1.useState)(null);
    const [span, setSpan] = (0, react_1.useState)(null);
    const [editing, setEditing] = (0, react_1.useState)(null);
    // widths set by dragging; `base` is the width prop they replace, so a new prop wins over them
    const [dragged, setDragged] = (0, react_1.useState)({});
    const [scrollTop, setScrollTop] = (0, react_1.useState)(0);
    const [scrollLeft, setScrollLeft] = (0, react_1.useState)(0);
    const [viewportHeight, setViewportHeight] = (0, react_1.useState)(0);
    const [viewportWidth, setViewportWidth] = (0, react_1.useState)(0);
    const [headHeight, setHeadHeight] = (0, react_1.useState)(0);
    const wrapRef = (0, react_1.useRef)(null);
    const headRef = (0, react_1.useRef)(null);
    const tableRef = (0, react_1.useRef)(null);
    const setTable = (0, useMergedRef_1.useMergedRef)(ref, tableRef);
    const frame = (0, react_1.useRef)(null);
    const baseId = (0, react_1.useId)();
    /* ---------- order ---------- */
    const sort = sortProp !== undefined ? sortProp : internalSort;
    const sorted = (0, react_1.useMemo)(() => {
        if (sortProp !== undefined || !internalSort)
            return rows;
        const col = columns.find((x) => x.key === internalSort.key);
        return col ? (0, cells_1.sortRows)(rows, col, internalSort.direction) : rows;
    }, [rows, columns, sortProp, internalSort]);
    const toggleSort = (key) => {
        const next = { key, direction: sort?.key === key && sort.direction === 'asc' ? 'desc' : 'asc' };
        if (sortProp === undefined)
            setInternalSort(next);
        onSortChange?.(next);
    };
    /* ---------- visible range ---------- */
    // track viewport and header size so the visible range stays correct on resize
    (0, react_1.useEffect)(() => {
        const wrap = wrapRef.current;
        if (!wrap)
            return;
        const measure = () => {
            setViewportHeight(wrap.clientHeight);
            setViewportWidth(wrap.clientWidth);
            setHeadHeight(headRef.current?.offsetHeight ?? 0);
        };
        measure();
        if (typeof ResizeObserver === 'undefined')
            return;
        const observer = new ResizeObserver(measure);
        observer.observe(wrap);
        if (headRef.current)
            observer.observe(headRef.current);
        return () => observer.disconnect();
    }, []);
    (0, react_1.useEffect)(() => () => {
        if (frame.current !== null)
            cancelAnimationFrame(frame.current);
    }, []);
    const syncScroll = () => {
        const wrap = wrapRef.current;
        if (!wrap)
            return;
        setScrollTop(wrap.scrollTop);
        setScrollLeft(wrap.scrollLeft);
    };
    const handleScroll = () => {
        if (frame.current !== null)
            return;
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
    const notifiedAt = (0, react_1.useRef)(-1);
    const latestEndReached = (0, react_1.useRef)(onEndReached);
    (0, react_1.useEffect)(() => {
        latestEndReached.current = onEndReached;
    });
    (0, react_1.useEffect)(() => {
        if (!nearEnd)
            notifiedAt.current = -1; // coming back retries, e.g. after a failed load
        else if (notifiedAt.current !== total) {
            notifiedAt.current = total;
            latestEndReached.current?.();
        }
    }, [nearEnd, total]);
    /* ---------- columns ---------- */
    const widthOf = (col) => {
        const own = dragged[col.key];
        if (own && own.base === col.width)
            return own.width;
        return col.width ?? (resizableColumns ? DEFAULT_COLUMN : undefined);
    };
    const widths = columns.map(widthOf);
    // with every width known the table takes exactly that, so resizing one column leaves the others alone
    const known = widths.every((w) => typeof w === 'number') ? widths : null;
    const sum = known ? known.reduce((a, b) => a + b, 0) : 0;
    // columns are only left out when they do not fit; otherwise they may stretch to fill the grid
    const virtualColumns = viewportWidth > 0 && sum > viewportWidth;
    const tableWidth = known && (resizableColumns || virtualColumns) ? sum : undefined;
    /** left side of each column, when it can be known without asking the browser */
    const lefts = known && tableWidth !== undefined ? [] : null;
    if (lefts)
        known.reduce((x, w) => (lefts.push(x), x + w), 0);
    let firstCol = 0;
    let endCol = columns.length;
    if (virtualColumns && lefts) {
        const right = scrollLeft + viewportWidth;
        const from = lefts.findIndex((x, i) => x + known[i] > scrollLeft);
        const to = lefts.findIndex((x) => x >= right);
        firstCol = Math.max(0, (from < 0 ? columns.length : from) - COLUMN_OVERSCAN);
        endCol = Math.min(columns.length, (to < 0 ? columns.length : to) + COLUMN_OVERSCAN);
    }
    const shown = columns.slice(firstCol, endCol);
    const gapLeft = virtualColumns && firstCol > 0 ? lefts[firstCol] : 0;
    const gapRight = virtualColumns && endCol < columns.length ? sum - lefts[endCol] : 0;
    const renderedCols = shown.length + (gapLeft ? 1 : 0) + (gapRight ? 1 : 0);
    const headCells = () => Array.from(headRef.current?.querySelectorAll('th') ?? []);
    const startResize = (index) => (e) => {
        e.stopPropagation();
        if (e.button !== 0)
            return;
        const measured = lefts ? known : headCells().map((th) => th.offsetWidth);
        const col = columns[index];
        let width = measured[index];
        (0, pointerDrag_1.startPointerDrag)(e, {
            onMove: (dx) => {
                width = Math.max(MIN_COLUMN, measured[index] + dx);
                // freeze the others at their current size: some may be flexible until now
                setDragged(Object.fromEntries(columns.map((x, i) => [x.key, { width: i === index ? width : measured[i], base: x.width }])));
            },
            onEnd: (moved) => {
                if (moved)
                    onColumnResize?.(col.key, width);
            },
        });
    };
    /* ---------- active cell ---------- */
    const cellMode = selectedCell !== undefined || !!onCellSelect || !!editable || rangeSelection;
    const active = selectedCell !== undefined ? selectedCell : internalCell;
    const order = sort ? `${sort.direction} ${sort.key}` : '';
    const anchor = rangeSelection && span && span.order === order && sameCell(span.active, active) ? span.anchor : active;
    /** `extend`: keeps the anchor and selects up to this cell */
    const select = (row, colKey, extend = false) => {
        if (!cellMode)
            return;
        const cell = { rowKey: rowKey(row), colKey };
        setSpan(rangeSelection && extend && anchor ? { anchor, active: cell, order } : null);
        if (sameCell(active, cell))
            return;
        if (selectedCell === undefined)
            setInternalCell(cell);
        onCellSelect?.(cell, row);
    };
    const scrollToCell = (rowIndex, colIndex) => {
        const wrap = wrapRef.current;
        if (!wrap)
            return;
        const top = rowIndex * rowHeight;
        const bottom = top + rowHeight + headHeight + FRAME * 2;
        if (top < wrap.scrollTop)
            wrap.scrollTop = top;
        else if (bottom > wrap.scrollTop + wrap.clientHeight)
            wrap.scrollTop = bottom - wrap.clientHeight;
        const head = lefts ? undefined : headCells()[colIndex];
        const left = lefts ? lefts[colIndex] : head?.offsetLeft ?? 0;
        const right = left + (lefts ? known[colIndex] : head?.offsetWidth ?? 0) + FRAME * 2;
        if (left < wrap.scrollLeft)
            wrap.scrollLeft = left;
        else if (right > wrap.scrollLeft + wrap.clientWidth)
            wrap.scrollLeft = Math.min(left, right - wrap.clientWidth);
    };
    const moveTo = (rowIndex, colIndex, extend = false) => {
        if (!total || !columns.length)
            return;
        const r = Math.min(total - 1, Math.max(0, rowIndex));
        const col = Math.min(columns.length - 1, Math.max(0, colIndex));
        select(sorted[r], columns[col].key, extend);
        scrollToCell(r, col);
    };
    const indexesOf = (cell) => ({
        row: cell ? sorted.findIndex((r) => rowKey(r) === cell.rowKey) : -1,
        col: cell ? columns.findIndex((x) => x.key === cell.colKey) : -1,
    });
    /* ---------- block of cells ---------- */
    // looking for a row among many takes a while: only when it can have changed
    const anchorRow = anchor?.rowKey;
    const activeRow = active?.rowKey;
    const [rowA, rowB] = (0, react_1.useMemo)(() => {
        if (!rangeSelection || activeRow === undefined)
            return [-1, -1];
        const a = sorted.findIndex((r) => rowKey(r) === activeRow);
        return [a, anchorRow === activeRow ? a : sorted.findIndex((r) => rowKey(r) === anchorRow)];
    }, [rangeSelection, sorted, anchorRow, activeRow]);
    const colA = rangeSelection && active ? columns.findIndex((x) => x.key === active.colKey) : -1;
    const colB = rangeSelection && anchor ? columns.findIndex((x) => x.key === anchor.colKey) : -1;
    const range = Math.min(rowA, rowB, colA, colB) < 0
        ? null
        : {
            top: Math.min(rowA, rowB),
            bottom: Math.max(rowA, rowB),
            left: Math.min(colA, colB),
            right: Math.max(colA, colB),
        };
    const isBlock = range !== null && (range.top < range.bottom || range.left < range.right);
    const inRange = (row, col) => range !== null && row >= range.top && row <= range.bottom && col >= range.left && col <= range.right;
    const corners = range && [
        { rowKey: rowKey(sorted[range.top]), colKey: columns[range.left].key },
        { rowKey: rowKey(sorted[range.bottom]), colKey: columns[range.right].key },
    ];
    const rangeId = corners ? JSON.stringify(corners) : '';
    const notifiedRange = (0, react_1.useRef)('');
    (0, react_1.useEffect)(() => {
        if (notifiedRange.current === rangeId)
            return;
        notifiedRange.current = rangeId;
        onRangeSelect?.(range && corners
            ? {
                from: corners[0],
                to: corners[1],
                rows: sorted.slice(range.top, range.bottom + 1),
                colKeys: columns.slice(range.left, range.right + 1).map((x) => x.key),
            }
            : null);
    });
    /** the cell under a point of the screen, or the closest one in view */
    const cellAt = (x, y) => {
        const wrap = wrapRef.current;
        const box = wrap.getBoundingClientRect();
        const inX = Math.min(wrap.clientWidth - 1, Math.max(0, x - box.left)) + wrap.scrollLeft - FRAME;
        const inY = Math.min(wrap.clientHeight - 1, Math.max(headHeight + FRAME, y - box.top)) + wrap.scrollTop;
        const starts = lefts ?? headCells().map((th) => th.offsetLeft);
        let col = starts.length - 1;
        while (col > 0 && starts[col] > inX)
            col--;
        return { row: Math.min(total - 1, Math.max(0, Math.floor((inY - FRAME - headHeight) / rowHeight))), col };
    };
    const extendTo = (row, col) => {
        if (row !== rowA || col !== colA)
            select(sorted[row], columns[col].key, true);
    };
    // a drag lasts many renders (more rows can even arrive meanwhile): always the latest functions
    const live = (0, react_1.useRef)({ cellAt, extendTo });
    (0, useIsoLayoutEffect_1.useIsoLayoutEffect)(() => {
        live.current = { cellAt, extendTo };
    });
    const rangeDragged = (0, react_1.useRef)(false);
    const stopDrag = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => () => stopDrag.current?.(), []);
    const startRange = (row, colKey) => (e) => {
        rangeDragged.current = false;
        // a finger scrolls; Ctrl+click is the right button on a Mac; and the content may have its own controls
        if (e.button !== 0 || e.ctrlKey || e.pointerType === 'touch')
            return;
        if (e.target.closest('input, textarea, select, button, a'))
            return;
        // cells cannot be selected as text, so old selections elsewhere would stay, and be what Ctrl+C copies
        window.getSelection()?.removeAllRanges();
        select(row, colKey, e.shiftKey);
        let point = null;
        let timer = 0;
        const follow = () => {
            const wrap = wrapRef.current;
            if (!wrap || !point)
                return;
            const box = wrap.getBoundingClientRect();
            // out of the grid it scrolls, faster the further away
            const beyond = (at, start, end) => Math.max(-60, Math.min(60, (at < start ? at - start : Math.max(0, at - end)) / 2));
            const dx = beyond(point.x, box.left, box.left + wrap.clientWidth);
            const dy = beyond(point.y, box.top + headHeight, box.top + wrap.clientHeight);
            if (dx)
                wrap.scrollLeft += dx;
            if (dy)
                wrap.scrollTop += dy;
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
        (0, pointerDrag_1.startPointerDrag)(e, {
            onMove: (_dx, _dy, event) => {
                if (stopDrag.current !== stop)
                    return;
                point = { x: event.clientX, y: event.clientY };
                rangeDragged.current = true;
                if (!timer)
                    follow();
            },
            onEnd: stop,
        }, { capture: false });
    };
    /* ---------- editing ---------- */
    const editingRef = (0, react_1.useRef)(null);
    const draft = (0, react_1.useRef)(null); // null: untouched
    const canEdit = (row, colKey) => cellState?.(row, colKey) !== 'deleted' && (typeof editable === 'function' ? editable(row, colKey) : editable);
    const startEdit = (row, col, typing = false) => {
        if (!canEdit(row, col.key))
            return;
        const value = col.accessor(row);
        const next = {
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
    const finishEdit = (value) => {
        const cell = editingRef.current;
        if (!cell)
            return; // already finished: removing the editor blurs it
        editingRef.current = null;
        setEditing(null);
        if (value !== undefined)
            save(cell, value);
    };
    const save = (cell, value) => {
        const { row, col } = indexesOf(cell);
        if (row < 0 || col < 0)
            return; // the row is gone
        if (!sameValue(columns[col].accessor(sorted[row]), value))
            onCellEdit?.(sorted[row], cell.colKey, value);
    };
    const pending = () => (draft.current === null ? undefined : draft.current);
    // scrolling the cell out of view removes the editor: keep what was typed
    const editingVisible = !editing || (visible.some((r) => rowKey(r) === editing.rowKey) && shown.some((x) => x.key === editing.colKey));
    (0, react_1.useEffect)(() => {
        if (!editingVisible)
            finishEdit(pending());
    });
    const focusGrid = () => tableRef.current?.focus({ preventScroll: true });
    const onEditorKeyDown = (e) => {
        e.stopPropagation();
        if (e.nativeEvent.isComposing)
            return;
        const { row, col } = indexesOf(editingRef.current);
        if (e.key === 'Escape')
            finishEdit(undefined);
        else if (e.key === '0' && (e.ctrlKey || e.metaKey))
            finishEdit(null);
        else if (e.key === 'Enter' || e.key === 'Tab')
            finishEdit(pending());
        else
            return;
        // also marks Escape as used, so a Dialog around the grid stays open
        e.preventDefault();
        focusGrid();
        if (e.key === 'Enter')
            moveTo(row + 1, col);
        if (e.key === 'Tab')
            moveBy(row, col, e.shiftKey ? -1 : 1);
    };
    /** next or previous cell, going on to the neighbouring row */
    const moveBy = (row, col, step) => {
        const n = row * columns.length + col + step;
        if (n >= 0 && n < total * columns.length)
            moveTo(Math.floor(n / columns.length), n % columns.length);
    };
    /* ---------- several cells at once ---------- */
    /** the selected block, or else the active cell */
    const currentBlock = () => {
        if (range)
            return range;
        const { row, col } = indexesOf(active ?? null);
        return row < 0 || col < 0 ? null : { top: row, bottom: row, left: col, right: col };
    };
    /** Writes a table of values from a cell on: into the rows that exist, and the rest apart. */
    const writeCellsFrom = (top, left, values) => {
        const changes = [];
        const extraRows = [];
        values.forEach((line, i) => {
            const row = sorted[top + i];
            const cells = line.slice(0, columns.length - left).map((value, j) => ({ col: columns[left + j], value }));
            if (top + i >= total) {
                extraRows.push(Object.fromEntries(cells.map(({ col, value }) => [col.key, value])));
                return;
            }
            for (const { col, value } of cells) {
                if (canEdit(row, col.key) && !sameValue(col.accessor(row), value))
                    changes.push({ row, colKey: col.key, value });
            }
        });
        if (changes.length || extraRows.length)
            onCellsEdit?.(changes, extraRows);
    };
    const fill = (block, value) => {
        const line = Array(block.right - block.left + 1).fill(value);
        writeCellsFrom(block.top, block.left, Array(block.bottom - block.top + 1).fill(line));
    };
    /** the block to copy, unless the user is copying something else */
    const blockToCopy = () => {
        const table = tableRef.current;
        if (!cellMode || !table || table.getRootNode().activeElement !== table)
            return null;
        const text = window.getSelection();
        return text && !text.isCollapsed ? null : currentBlock();
    };
    const copy = (e) => {
        const block = blockToCopy();
        if (!block || !e.clipboardData)
            return;
        e.preventDefault();
        (0, clipboard_1.writeCells)(e.clipboardData, sorted.slice(block.top, block.bottom + 1), columns.slice(block.left, block.right + 1));
    };
    const canPaste = () => {
        const table = tableRef.current;
        return !!onCellsEdit && !!editable && !!table && table.getRootNode().activeElement === table;
    };
    const paste = (e) => {
        const block = canPaste() ? currentBlock() : null;
        const values = block && e.clipboardData ? (0, clipboard_1.readCells)(e.clipboardData) : [];
        if (!block || !values.length)
            return;
        e.preventDefault();
        if (values.length === 1 && values[0].length === 1) {
            fill(block, values[0][0]);
            return;
        }
        writeCellsFrom(block.top, block.left, values);
        // leave selected what was pasted
        if (!rangeSelection)
            return;
        const bottom = Math.min(total, block.top + values.length) - 1;
        const right = Math.min(columns.length, block.left + Math.max(...values.map((line) => line.length))) - 1;
        selectBlock(block.top, block.left, bottom, right);
    };
    /** the active cell goes to the first corner */
    const selectBlock = (top, left, bottom, right) => {
        const first = { rowKey: rowKey(sorted[top]), colKey: columns[left].key };
        select(sorted[top], columns[left].key);
        setSpan({ anchor: { rowKey: rowKey(sorted[bottom]), colKey: columns[right].key }, active: first, order });
    };
    // On the document: with nothing selected, some browsers send these events to the body.
    // Safari only sends copy and paste if the "before" ones are prevented.
    const clipboard = (0, react_1.useRef)({ copy, paste, blockToCopy, canPaste });
    (0, react_1.useEffect)(() => {
        clipboard.current = { copy, paste, blockToCopy, canPaste };
    });
    (0, react_1.useEffect)(() => {
        const doc = tableRef.current?.ownerDocument;
        if (!cellMode || !doc)
            return;
        const listeners = {
            copy: (e) => !e.defaultPrevented && clipboard.current.copy(e),
            paste: (e) => !e.defaultPrevented && clipboard.current.paste(e),
            beforecopy: (e) => clipboard.current.blockToCopy() && e.preventDefault(),
            beforepaste: (e) => clipboard.current.canPaste() && e.preventDefault(),
        };
        Object.entries(listeners).forEach(([type, listener]) => doc.addEventListener(type, listener));
        return () => Object.entries(listeners).forEach(([type, listener]) => doc.removeEventListener(type, listener));
    }, [cellMode]);
    /* ---------- keyboard and context menu of the table ---------- */
    const handleKeyDown = (e) => {
        onKeyDown?.(e);
        // only when the table itself has the focus, not a header or something rendered in a cell
        if (!cellMode || e.defaultPrevented || e.target !== e.currentTarget)
            return;
        const { row, col } = indexesOf(active ?? null);
        const has = row >= 0 && col >= 0;
        const page = Math.max(1, Math.floor(bodyHeight / rowHeight) - 1);
        const ctrl = e.ctrlKey || e.metaKey;
        const target = {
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
            if (has || (ctrl && (e.key === 'Home' || e.key === 'End')))
                moveTo(...target[e.key], e.shiftKey);
            else
                moveTo(Math.ceil(bodyTop / rowHeight), 0);
            return;
        }
        if (rangeSelection && ctrl && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'a' && total && columns.length) {
            e.preventDefault();
            selectBlock(0, 0, total - 1, columns.length - 1);
            return;
        }
        if (!has)
            return;
        if (e.key === '0' && ctrl && isBlock && onCellsEdit) {
            e.preventDefault();
            fill(range, null);
        }
        else if (e.key === '0' && ctrl) {
            if (!canEdit(sorted[row], columns[col].key))
                return;
            e.preventDefault();
            save({ rowKey: rowKey(sorted[row]), colKey: columns[col].key }, null);
        }
        else if (e.key === 'F2' || e.key === 'Enter') {
            e.preventDefault();
            openEditor(row, col, false);
        }
        else if (isTyping(e)) {
            // not prevented: the editor already has the focus when the browser handles the key,
            // so it writes there by itself. Accents, IMEs and keyboard layouts just work.
            openEditor(row, col, true);
        }
    };
    /** Edits a cell that may be scrolled out of view, with the editor focused on return. */
    const openEditor = (row, col, typing) => {
        if (!canEdit(sorted[row], columns[col].key))
            return;
        scrollToCell(row, col);
        (0, react_dom_1.flushSync)(() => {
            syncScroll();
            startEdit(sorted[row], columns[col], typing);
        });
    };
    const handleContextMenu = (e) => {
        onContextMenu?.(e);
        // the menu key targets the focused table: send it to the active cell, with its position
        if (!onCellContextMenu || e.target !== e.currentTarget || !activeId)
            return;
        const cell = document.getElementById(activeId);
        if (!cell)
            return;
        e.preventDefault();
        const box = cell.getBoundingClientRect();
        cell.dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: box.left + 8, clientY: box.bottom }));
    };
    const cellId = (rowIndex, colIndex) => `${baseId}-${rowIndex}-${colIndex}`;
    const activeVisible = cellMode && active ? visible.findIndex((r) => rowKey(r) === active.rowKey) : -1;
    const activeCol = active ? columns.findIndex((x) => x.key === active.colKey) : -1;
    const activeId = activeVisible >= 0 && activeCol >= firstCol && activeCol < endCol ? cellId(start + activeVisible, activeCol) : undefined;
    return ((0, jsx_runtime_1.jsx)("div", { ref: wrapRef, className: (0, utils_1.cx)(DataGrid_styles_1.dataGridClasses.wrap, VirtualDataGrid_styles_1.virtualDataGridClasses.wrap, rangeSelection && VirtualDataGrid_styles_1.virtualDataGridClasses.ranges, className), style: { height, ...style }, onScroll: handleScroll, children: (0, jsx_runtime_1.jsxs)("table", { ref: setTable, role: cellMode ? 'grid' : undefined, tabIndex: cellMode ? 0 : undefined, "aria-activedescendant": activeId, className: (0, utils_1.cx)(DataGrid_styles_1.dataGridClasses.table, VirtualDataGrid_styles_1.virtualDataGridClasses.table), style: { width: tableWidth }, "aria-rowcount": total + 1, "aria-colcount": virtualColumns ? columns.length : undefined, "aria-multiselectable": rangeSelection || undefined, onKeyDown: handleKeyDown, onContextMenu: handleContextMenu, ...rest, children: [(0, jsx_runtime_1.jsxs)("colgroup", { children: [gapLeft > 0 && (0, jsx_runtime_1.jsx)("col", { style: { width: gapLeft } }), shown.map((col, i) => ((0, jsx_runtime_1.jsx)("col", { style: { width: widths[firstCol + i] } }, col.key))), gapRight > 0 && (0, jsx_runtime_1.jsx)("col", { style: { width: gapRight } })] }), (0, jsx_runtime_1.jsx)("thead", { ref: headRef, children: (0, jsx_runtime_1.jsxs)("tr", { "aria-rowindex": 1, children: [gapLeft > 0 && (0, jsx_runtime_1.jsx)("td", { className: VirtualDataGrid_styles_1.virtualDataGridClasses.gap, "aria-hidden": "true" }), shown.map((col, i) => {
                                const sortable = col.sortable !== false;
                                const isSorted = sort?.key === col.key;
                                return ((0, jsx_runtime_1.jsxs)("th", { scope: "col", "aria-colindex": virtualColumns ? firstCol + i + 1 : undefined, "aria-sort": isSorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined, className: (0, utils_1.cx)(DataGrid_styles_1.dataGridClasses.th, resizableColumns && VirtualDataGrid_styles_1.virtualDataGridClasses.th, isSorted && DataGrid_styles_1.dataGridClasses.thPressed), tabIndex: sortable ? 0 : undefined, onClick: sortable ? () => toggleSort(col.key) : undefined, onKeyDown: sortable
                                        ? (e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                                e.preventDefault();
                                                toggleSort(col.key);
                                            }
                                        }
                                        : undefined, children: [col.header, isSorted && ((0, jsx_runtime_1.jsx)("span", { className: DataGrid_styles_1.dataGridClasses.sortMark, "aria-hidden": "true", children: sort.direction === 'asc' ? '▲' : '▼' })), resizableColumns && ((0, jsx_runtime_1.jsx)("span", { className: VirtualDataGrid_styles_1.virtualDataGridClasses.resizer, "aria-hidden": "true", onPointerDown: startResize(firstCol + i), onClick: (e) => e.stopPropagation() }))] }, col.key));
                            }), gapRight > 0 && (0, jsx_runtime_1.jsx)("td", { className: VirtualDataGrid_styles_1.virtualDataGridClasses.gap, "aria-hidden": "true" })] }) }), (0, jsx_runtime_1.jsxs)("tbody", { children: [start > 0 && ((0, jsx_runtime_1.jsx)("tr", { className: VirtualDataGrid_styles_1.virtualDataGridClasses.spacer, "aria-hidden": "true", style: { height: start * rowHeight }, children: (0, jsx_runtime_1.jsx)("td", { colSpan: renderedCols }) })), visible.map((row, i) => {
                            const index = start + i;
                            const key = rowKey(row);
                            return ((0, jsx_runtime_1.jsxs)("tr", { "aria-rowindex": index + 2, style: { height: rowHeight }, className: (0, utils_1.cx)(index % 2 === 1 && DataGrid_styles_1.dataGridClasses.rowAlt, selectedKey === key && DataGrid_styles_1.dataGridClasses.rowSelected), onClick: onRowClick ? () => !rangeDragged.current && onRowClick(row) : undefined, children: [gapLeft > 0 && (0, jsx_runtime_1.jsx)("td", { className: VirtualDataGrid_styles_1.virtualDataGridClasses.gap, "aria-hidden": "true" }), shown.map((col, i) => {
                                        const j = firstCol + i;
                                        const state = cellState?.(row, col.key);
                                        const isActive = cellMode && active?.rowKey === key && active.colKey === col.key;
                                        const isSelected = inRange(index, j);
                                        const isEditing = editing?.rowKey === key && editing.colKey === col.key;
                                        return ((0, jsx_runtime_1.jsx)("td", { id: cellMode ? cellId(index, j) : undefined, "aria-colindex": virtualColumns ? j + 1 : undefined, "aria-selected": cellMode ? isActive || isSelected : undefined, "data-state": state ?? undefined, className: (0, utils_1.cx)(DataGrid_styles_1.dataGridClasses.td, VirtualDataGrid_styles_1.virtualDataGridClasses.td, state && `${VirtualDataGrid_styles_1.virtualDataGridClasses.td}--${state}`, isBlock && isSelected && VirtualDataGrid_styles_1.virtualDataGridClasses.tdRange, isActive && VirtualDataGrid_styles_1.virtualDataGridClasses.tdSelected, isEditing && VirtualDataGrid_styles_1.virtualDataGridClasses.tdEditing), onPointerDown: rangeSelection ? startRange(row, col.key) : undefined, onClick: cellMode ? (e) => select(row, col.key, e.shiftKey) : undefined, onDoubleClick: editable ? () => startEdit(row, col) : undefined, onContextMenu: onCellContextMenu
                                                ? (e) => {
                                                    if (!isSelected)
                                                        select(row, col.key);
                                                    onCellContextMenu(row, col.key, e);
                                                }
                                                : undefined, children: isEditing ? ((0, jsx_runtime_1.jsx)(CellEditor, { editing: editing, height: rowHeight, label: typeof col.header === 'string' ? col.header : col.key, onDraft: (text) => {
                                                    draft.current = text;
                                                }, onKeyDown: onEditorKeyDown, onBlur: () => finishEdit(pending()) })) : ((0, jsx_runtime_1.jsx)("div", { className: VirtualDataGrid_styles_1.virtualDataGridClasses.cell, style: { height: rowHeight, lineHeight: `${rowHeight}px` }, children: (0, cells_1.renderCell)(col, row) })) }, col.key));
                                    }), gapRight > 0 && (0, jsx_runtime_1.jsx)("td", { className: VirtualDataGrid_styles_1.virtualDataGridClasses.gap, "aria-hidden": "true" })] }, key));
                        }), end < total && ((0, jsx_runtime_1.jsx)("tr", { className: VirtualDataGrid_styles_1.virtualDataGridClasses.spacer, "aria-hidden": "true", style: { height: (total - end) * rowHeight }, children: (0, jsx_runtime_1.jsx)("td", { colSpan: renderedCols }) }))] })] }) }));
}
exports.VirtualDataGrid = (0, react_1.forwardRef)(VirtualDataGridInner);
