import type { HTMLAttributes, ReactNode } from 'react';
export interface WindowPosition {
    x: number;
    y: number;
}
export interface WindowSize {
    width: number;
    height: number;
}
export interface WindowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    title?: ReactNode;
    /** small icon rendered at the left of the titlebar */
    icon?: ReactNode;
    active?: boolean;
    /** show [-] [square] [X] buttons */
    minimizable?: boolean;
    maximizable?: boolean;
    closable?: boolean;
    onMinimize?: () => void;
    onMaximize?: () => void;
    onClose?: () => void;
    /** allow dragging by the titlebar (implied by onPositionChange) */
    draggable95?: boolean;
    /**
     * Places the window at x, y (px) inside its closest positioned ancestor.
     * Controlled: update it from onPositionChange.
     */
    position?: WindowPosition;
    /** called while dragging the titlebar, and when resizing from the top or left */
    onPositionChange?: (position: WindowPosition) => void;
    /** allow resizing from the borders: all of them with `position`; right and bottom without it */
    resizable?: boolean;
    /** size in px. Controlled: update it from onSizeChange. Use width/height for an initial size */
    size?: WindowSize;
    /** called while resizing */
    onSizeChange?: (size: WindowSize) => void;
    /** smallest size reachable by resizing, in px (default 120 x 60) */
    minWidth?: number;
    minHeight?: number;
    width?: number | string;
    height?: number | string;
}
