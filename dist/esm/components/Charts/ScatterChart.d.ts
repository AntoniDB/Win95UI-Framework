import type { ReactElement, Ref } from 'react';
import type { ChartHandle, ScatterChartProps } from './Charts.types.js';
/** A mark per row, where two of its values cross. */
export declare const ScatterChart: <Row extends object>(props: ScatterChartProps<Row> & {
    ref?: Ref<ChartHandle>;
}) => ReactElement;
