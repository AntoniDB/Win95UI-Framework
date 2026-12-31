import type { ReactElement, Ref } from 'react';
import type { BarChartProps, ChartHandle } from './Charts.types.js';
/** Vertical or horizontal bars, one per row and series. */
export declare const BarChart: <Row extends object>(props: BarChartProps<Row> & {
    ref?: Ref<ChartHandle>;
}) => ReactElement;
