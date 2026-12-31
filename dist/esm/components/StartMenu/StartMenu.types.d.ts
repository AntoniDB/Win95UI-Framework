import type { HTMLAttributes, RefObject } from 'react';
import type { MenuEntry } from '../Menu/index.js';
export interface StartMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
    open: boolean;
    items: MenuEntry[];
    onSelect?: (id: string) => void;
    /** called after selecting an item, on Escape and on an outside click */
    onClose?: () => void;
    /** text of the vertical side band */
    brand?: string;
    /**
     * Button that toggles the menu, so pressing it does not count as an outside
     * click. Not needed for the Start button of Taskbar.
     */
    anchorRef?: RefObject<HTMLElement | null>;
}
