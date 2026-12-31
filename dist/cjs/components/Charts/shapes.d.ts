/** Outlines, as the `d` of a <path>: one per series is much faster than an element per value. */
/**
 * Tones of the 16 color palette, some a little lighter. In this order two
 * neighbours can be told apart with color blindness, and also the first and any other.
 */
export declare const chartColors: readonly string[];
export interface Point {
    x: number;
    y: number;
}
export interface Box extends Point {
    width: number;
    height: number;
}
export declare const boxPath: ({ x, y, width, height }: Box) => string;
/** Mark of a series: with its shape, it can be told apart without its color. */
export declare const markPath: (series: number, x: number, y: number, r: number) => string;
export declare const linePath: (points: readonly Point[]) => string;
/**
 * With several points per pixel, leaves the first, the lowest, the highest and
 * the last of each one: it looks the same and no peak is lost.
 */
export declare function thin<P extends Point>(points: readonly P[]): readonly P[];
export interface Ellipse extends Point {
    rx: number;
    ry: number;
}
/** Slice between two angles, in radians and clockwise. `hole`: size of the center, 0 to 1 */
export declare function slicePath(e: Ellipse, from: number, to: number, hole?: number): string;
/** Side of a slice that is seen from the front, or '' */
export declare function wallPath(e: Ellipse, from: number, to: number, depth: number): string;
