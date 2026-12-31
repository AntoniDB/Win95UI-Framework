import type { HTMLAttributes } from 'react';
export type TransitionType = 'fade' | 'slide' | 'collapse' | 'zoom';
export type TransitionDirection = 'up' | 'down' | 'left' | 'right';
export interface TransitionProps extends HTMLAttributes<HTMLDivElement> {
    /** whether the children are shown */
    in: boolean;
    type?: TransitionType;
    /** where `slide` moves to when it appears (default `down`) */
    direction?: TransitionDirection;
    /** ms (default 200) */
    duration?: number;
    /** animate also the first time, if it starts shown */
    appear?: boolean;
    /** take the children out of the page while they are hidden */
    unmountOnExit?: boolean;
    onEntered?: () => void;
    onExited?: () => void;
}
