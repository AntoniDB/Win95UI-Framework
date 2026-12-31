import type { HTMLAttributes, ReactNode } from 'react';
export type SplitDirection = 'horizontal' | 'vertical';
export interface SplitPaneProps extends HTMLAttributes<HTMLDivElement> {
    /** 'horizontal' lays the panes out side by side, 'vertical' stacks them */
    direction?: SplitDirection;
    /** size of each pane in % (they add up to 100). Controlled: update it from onSizesChange */
    sizes?: number[];
    /** initial sizes in % when `sizes` is not given (default: equal parts) */
    defaultSizes?: number[];
    /** called while dragging and on every keyboard change; a collapsed pane is reported as 0 */
    onSizesChange?: (sizes: number[]) => void;
    /** minimum size of each pane in px */
    minSizes?: number[];
    /** which panes can collapse to 0: all of them, or one flag per pane */
    collapsible?: boolean | boolean[];
    /** accessible name of the dividers */
    dividerLabel?: string;
    /** each child is a pane */
    children?: ReactNode;
}
