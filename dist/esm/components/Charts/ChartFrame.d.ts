import type { ReactElement, ReactNode, Ref } from 'react';
import type { ChartBaseProps, ChartHandle, ChartLabels } from './Charts.types.js';
import type { Kit, LegendItem } from './layout.js';
import type { Box } from './shapes.js';
/** What is being pointed at. `series` is -1 if it is none in particular. */
export interface Active {
    index: number;
    series: number;
}
export interface TipRow {
    label: string;
    value: string;
    color: string;
}
export interface Tip {
    x: number;
    y: number;
    title?: string;
    rows: TipRow[];
    /** row of the active series */
    active: number;
}
/** A chart with its size: what is seen and how to find its values. */
export interface Drawing<Target> {
    marks: ReactNode;
    /** number of series, and of values of one of them (-1: any) */
    series: number;
    count: (series: number) => number;
    /** the values go down the page: the up and down arrows go through them */
    isVertical?: boolean;
    pick: (x: number, y: number) => Active | null;
    tip: (active: Active) => Tip;
    /** drawn over the active value */
    highlight: (active: Active) => ReactNode;
    target: (active: Active) => Target | null;
    /** value of another series when moving to it (default: the same position) */
    jump?: (active: Active, series: number) => number;
}
interface FrameProps<Target> extends Omit<ChartBaseProps, 'colors' | 'formatValue' | 'legend' | 'labels'> {
    noData: string;
    /** null: no data. A new function draws the chart again */
    draw: ((area: Box, kit: Kit) => Drawing<Target>) | null;
    items: LegendItem[];
    legendSide?: 'right' | 'bottom';
    onPress?: (target: Target) => void;
}
export declare const LABELS: ChartLabels;
export declare const ChartFrame: <Target>(props: FrameProps<Target> & {
    ref?: Ref<ChartHandle>;
}) => ReactElement;
export {};
