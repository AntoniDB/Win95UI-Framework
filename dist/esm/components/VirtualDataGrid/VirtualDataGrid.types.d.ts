import type { HTMLAttributes, MouseEvent } from 'react';
import type { DataGridColumn, SortDirection } from '../DataGrid/DataGrid.types';
export type CellState = 'modified' | 'added' | 'deleted';
export interface GridCell {
    rowKey: string;
    colKey: string;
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
    /** all the cells, or a function that says which ones */
    editable?: boolean | ((row: Row, colKey: string) => boolean);
    /**
     * The user changed a cell. The grid does not touch `rows`: apply the change
     * there. `value` is the text as typed, or null for NULL (Ctrl+0).
     */
    onCellEdit?: (row: Row, colKey: string, value: string | null) => void;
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
