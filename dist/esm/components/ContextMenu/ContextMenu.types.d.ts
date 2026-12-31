import type { HTMLAttributes } from 'react';
import type { MenuEntry } from '../Menu/index.js';
export interface ContextMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children'> {
    open: boolean;
    /** position in the viewport: clientX and clientY of the contextmenu event */
    x: number;
    y: number;
    items: MenuEntry[];
    /** called with the id of the selected leaf item, before onClose */
    onSelect?: (id: string) => void;
    /** called after selecting an item, on Escape, Tab, window resize and an outside press */
    onClose?: () => void;
}
