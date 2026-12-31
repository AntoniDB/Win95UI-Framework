/** Pure size arithmetic of SplitPane. Every value is a % of the space shared by the panes. */
export interface PaneLimits {
    min: number[];
    collapsible: boolean[];
}
/** Scales sizes to add up to 100; falls back to equal parts if they do not match the panes. */
export declare function normalizeSizes(sizes: number[] | undefined, count: number): number[];
/**
 * Moves the divider between panes `index` and `index + 1` so the first one
 * measures `target`. Only those two panes change.
 */
export declare function moveDivider(sizes: number[], index: number, target: number, limits: PaneLimits): number[];
/** Like moveDivider, but a collapsed pane opens at its minimum instead of needing to pass half of it. */
export declare function stepDivider(sizes: number[], index: number, delta: number, limits: PaneLimits): number[];
/** Pane that Enter / double click on a divider collapses or restores, or -1. */
export declare function toggleTarget(sizes: number[], index: number, collapsible: boolean[]): number;
/** Collapses `pane`, or restores it to `restoreTo` if it is already collapsed. */
export declare function togglePane(sizes: number[], index: number, pane: number, restoreTo: number, limits: PaneLimits): number[];
