import type { ReactNode } from 'react';
import type { DataGridColumn, SortDirection } from './DataGrid.types.js';
/** Content of a cell, shared by DataGrid and VirtualDataGrid. */
export declare function renderCell<Row>(col: DataGridColumn<Row>, row: Row): ReactNode;
/** Sorted copy of the rows. Empty values go last in both directions. */
export declare function sortRows<Row>(rows: Row[], col: DataGridColumn<Row>, direction: SortDirection): Row[];
