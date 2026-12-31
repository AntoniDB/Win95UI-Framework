import type { HTMLAttributes, ReactNode } from 'react';
export interface DialogProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    open: boolean;
    title: string;
    /**
     * Called by the title bar X and by Escape. The dialog never closes on its own:
     * set `open` to false, here or from your buttons. Without it, there is no X.
     */
    onClose?: () => void;
    children?: ReactNode;
    /** row of buttons at the bottom; stays visible when the content scrolls */
    footer?: ReactNode;
    width?: number | string;
}
