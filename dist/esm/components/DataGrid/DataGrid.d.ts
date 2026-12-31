import type { ForwardedRef, ReactElement } from 'react';
import type { DataGridProps } from './DataGrid.types.js';
export declare const DataGrid: <Row>(props: DataGridProps<Row> & {
    ref?: ForwardedRef<HTMLTableElement>;
}) => ReactElement;
