import type { HTMLAttributes } from 'react';
export interface ChartHandle {
    /** The chart as an SVG document, to save or copy. `''` if it is not drawn yet. */
    toSvg: () => string;
}
export interface ChartLabels {
    noData: string;
    /** slice with what does not fit in `maxSlices` */
    others: string;
}
export interface ChartSeries {
    /** field of the rows with its values */
    key: string;
    /** name in the legend (default: the key) */
    label?: string;
    color?: string;
}
export interface ChartPoint<Row> {
    row: Row;
    /** position of the row in `data` */
    index: number;
    /** key of the series */
    key: string;
    value: number;
}
export interface ChartBaseProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
    /** drawn at the top; it is also the name of the chart for screen readers */
    title?: string;
    /** px (default 240) */
    height?: number;
    /** px. By default it fills its container and follows its size */
    width?: number;
    /** in order. After the last one they start again */
    colors?: readonly string[];
    /** by default, only if there is more than one series */
    legend?: boolean;
    /** of the axis and the tooltip */
    formatValue?: (value: number) => string;
    labels?: Partial<ChartLabels>;
}
export interface CartesianProps<Row> extends ChartBaseProps {
    data: readonly Row[];
    /** field of the rows for the horizontal axis */
    x: string;
    series: readonly ChartSeries[];
    onPointClick?: (point: ChartPoint<Row>) => void;
}
export interface BarChartProps<Row extends object> extends CartesianProps<Row> {
    /** one series over another instead of side by side */
    stacked?: boolean;
    /** better for long names */
    horizontal?: boolean;
    formatX?: (value: unknown) => string;
}
export type ChartXType = 'category' | 'number' | 'date';
export interface LineChartProps<Row extends object> extends CartesianProps<Row> {
    /** fill down to zero */
    area?: boolean;
    /** areas one over another */
    stacked?: boolean;
    /**
     * By default, `number` or `date` if all the values are numbers or `Date`, and
     * `category` if not. Pass `date` for dates that come as text.
     */
    xType?: ChartXType;
    /** gets a `Date` or a number if the axis is of that type */
    formatX?: (value: any) => string;
}
export interface ScatterChartProps<Row extends object> extends CartesianProps<Row> {
    /** by default, `date` if all the values are `Date` */
    xType?: 'number' | 'date';
    /** gets a `Date` or a number */
    formatX?: (value: any) => string;
}
export interface PieSlice<Row> {
    name: string;
    value: number;
    /** 0 to 1 */
    share: number;
    /** more than one in the slice of the others */
    rows: Row[];
}
export interface PieChartProps<Row extends object> extends ChartBaseProps {
    data: readonly Row[];
    /** field with the name of each slice */
    name: string;
    /** field with its size */
    value: string;
    donut?: boolean;
    /** as in the spreadsheets of the time. Not with `donut` */
    effect3d?: boolean;
    /** with more, the smallest ones are joined in one (default 8) */
    maxSlices?: number;
    /** percentages around it (default true) */
    showPercent?: boolean;
    onPointClick?: (slice: PieSlice<Row>) => void;
}
