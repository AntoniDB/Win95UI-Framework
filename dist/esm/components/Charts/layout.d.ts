/** Texts, axes and legend. Colors and fonts go inline so that toSvg() copies them. */
import type { CSSProperties, ReactNode } from 'react';
import type { Win95Theme } from '../../theme/index.js';
import type { Measure } from '../../internal/measureText.js';
import type { Box } from './shapes.js';
export interface Kit {
    theme: Win95Theme;
    measure: Measure;
}
/** For each <text>: the base CSS gives a size to all the elements, so they do not inherit it. */
export declare const textStyle: ({ typography }: Win95Theme, isTitle?: boolean) => CSSProperties;
/** Cuts a text that does not fit. */
export declare function fitText(text: string, width: number, measure: Measure): string;
export interface Plot extends Box {
    labels: {
        left: number;
        bottom: number;
        isRotated: boolean;
    };
    /** one label of each so many is drawn */
    every: {
        left: number;
        bottom: number;
    };
}
/** What is left for the data once the labels of the axes have their room. */
export declare function layoutPlot(area: Box, { measure }: Kit, left: string[], bottom: string[], bands: 'left' | 'bottom' | null): Plot;
export interface AxisLabel {
    at: number;
    text: string;
}
export declare function Axes({ plot, kit, left, bottom, grid, zero, }: {
    plot: Plot;
    kit: Kit;
    left: AxisLabel[];
    bottom: AxisLabel[];
    grid: ('left' | 'bottom')[];
    /** line where the values start, drawn over the grid */
    zero?: {
        x: number;
    } | {
        y: number;
    };
}): import("react").JSX.Element;
export interface LegendItem {
    label: string;
    color: string;
    /** shape of its mark; without it, a box */
    mark?: number;
    /** the mark goes on a line */
    isLine?: boolean;
}
/** Splits an area between the chart and its legend. */
export declare function layoutLegend(items: LegendItem[], side: 'right' | 'bottom', area: Box, { theme, measure }: Kit): {
    rest: Box;
    legend: ReactNode;
};
