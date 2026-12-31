import type { HTMLAttributes, MouseEvent } from 'react';
import type { DataGridColumn, SortDirection } from '../DataGrid/DataGrid.types.js';
export type CellState = 'modified' | 'added' | 'deleted';
export interface GridCell {
    rowKey: string;
    colKey: string;
}
/** Block of selected cells. */
export interface GridRange<Row> {
    /** top left corner */
    from: GridCell;
    /** bottom right corner */
    to: GridCell;
    rows: Row[];
    colKeys: string[];
}
export interface CellChange<Row> {
    row: Row;
    colKey: string;
    /** text, or null for NULL */
    value: string | null;
}
export interface GridSort {
    key: string;
    direction: SortDirection;
}
export interface VirtualDataGridProps<Row> extends Omit<HTMLAttributes<HTMLTableElement>, 'onSelect'> {
    columns: DataGridColumn<Row>[];
    rows: Row[];
    rowKey: (row: Row) => string;
    onRowClick?: (row: Row) => void;
    selectedKey?: string;
    /** required: the grid only renders the rows that fit in this height */
    height: number | string;
    /** fixed height of every row in px (default 22) */
    rowHeight?: number;
    /** extra rows rendered above and below the visible area (default 8) */
    overscan?: number;
    /** drag the right border of the headers. Columns without `width` start at 120px */
    resizableColumns?: boolean;
    /** called when the border is released; save the width in the column to keep it */
    onColumnResize?: (colKey: string, width: number) => void;
    /** active cell. Controlled: update it from onCellSelect. null: none */
    selectedCell?: GridCell | null;
    /** click, right click or keyboard */
    onCellSelect?: (cell: GridCell, row: Row) => void;
    /**
     * Select blocks of cells by dragging, with Shift or with Ctrl+A (default false).
     * Dragging no longer selects text.
     */
    rangeSelection?: boolean;
    /** the selected block changed; null: nothing selected */
    onRangeSelect?: (range: GridRange<Row> | null) => void;
    /** all the cells, or a function that says which ones */
    editable?: boolean | ((row: Row, colKey: string) => boolean);
    /**
     * The user changed a cell. The grid does not touch `rows`: apply the change
     * there. `value` is the text as typed, or null for NULL (Ctrl+0).
     */
    onCellEdit?: (row: Row, colKey: string, value: string | null) => void;
    /**
     * The user changed several cells at once: pasted, or set a block to NULL. Needed
     * to paste. As with onCellEdit, apply the changes to `rows`.
     * `extraRows`: pasted rows that did not fit below, by column key, to add them if you want.
     */
    onCellsEdit?: (changes: CellChange<Row>[], extraRows: Record<string, string | null>[]) => void;
    /** marks pending changes; 'deleted' cells cannot be edited */
    cellState?: (row: Row, colKey: string) => CellState | null | undefined;
    /**
     * Current order. Controlled: the grid shows it but does not sort `rows`, they
     * must come sorted (e.g. ORDER BY). null: none. Without it, the grid sorts.
     */
    sort?: GridSort | null;
    onSortChange?: (sort: GridSort) => void;
    /** the user is close to the last row: append more to `rows`. Called once per number of rows */
    onEndReached?: () => void;
    /** how many rows before the last one count as close (default 20) */
    endReachedThreshold?: number;
    /** right click or the menu key; call event.preventDefault() to show your own menu */
    onCellContextMenu?: (row: Row, colKey: string, event: MouseEvent<HTMLTableCellElement>) => void;
}
