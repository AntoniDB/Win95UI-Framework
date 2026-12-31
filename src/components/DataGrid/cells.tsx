import type { ReactNode } from 'react';
import { dataGridClasses as c } from './DataGrid.styles';
import type { DataGridColumn, SortDirection } from './DataGrid.types';

/** Content of a cell, shared by DataGrid and VirtualDataGrid. */
export function renderCell<Row>(col: DataGridColumn<Row>, row: Row): ReactNode {
  if (col.render) return col.render(row);
  const value = col.accessor(row);
  if (value === null) return <span className={c.nullValue}>NULL</span>;
  return typeof value === 'boolean' ? String(value) : value;
}

/** Sorted copy of the rows. Empty values go last in both directions. */
export function sortRows<Row>(rows: Row[], col: DataGridColumn<Row>, direction: SortDirection): Row[] {
  const sign = direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = col.accessor(a);
    const vb = col.accessor(b);
    const emptyA = va === null || va === undefined;
    const emptyB = vb === null || vb === undefined;
    if (emptyA || emptyB) return Number(emptyA) - Number(emptyB);
    if (typeof va === 'number' && typeof vb === 'number') return sign * (va - vb);
    return sign * String(va).localeCompare(String(vb));
  });
}
