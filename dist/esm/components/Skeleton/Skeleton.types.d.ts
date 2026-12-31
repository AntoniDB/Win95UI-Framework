import type { HTMLAttributes } from 'react';
export interface SkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** `text` is as tall as a line of text; `rect` fills what it is given (default `text`) */
    variant?: 'text' | 'rect';
    /** lines of text; the last one is shorter (default 1) */
    lines?: number;
    width?: number | string;
    /** of the whole `rect`, or of each line */
    height?: number | string;
    /** blink while it waits (default true) */
    animated?: boolean;
}
