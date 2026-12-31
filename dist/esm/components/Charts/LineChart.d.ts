import type { ReactElement, Ref } from 'react';
import type { ChartHandle, LineChartProps } from './Charts.types.js';
/** Lines or areas over names, numbers or dates. */
export declare const LineChart: <Row extends object>(props: LineChartProps<Row> & {
    ref?: Ref<ChartHandle>;
}) => ReactElement;
