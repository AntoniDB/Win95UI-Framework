import type { ReactElement, Ref } from 'react';
import type { ChartHandle, PieChartProps } from './Charts.types.js';
/** Parts of a whole, with a few slices. */
export declare const PieChart: <Row extends object>(props: PieChartProps<Row> & {
    ref?: Ref<ChartHandle>;
}) => ReactElement;
