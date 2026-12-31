import type { TransferListItem } from './TransferList.types.js';
export interface PaneProps {
    title: string;
    /** in view, already filtered */
    items: TransferListItem[];
    total: number;
    selected: ReadonlySet<string>;
    onSelect: (ids: string[]) => void;
    /** double click or Enter */
    onMove: (ids: string[]) => void;
    /** undefined: it has no search box */
    search?: string;
    onSearch: (text: string) => void;
    searchLabel: string;
    height: number | string;
    disabled: boolean;
}
/** One of the lists: several items can be selected, with Ctrl and Shift as in Windows. */
export declare function Pane(props: PaneProps): import("react").JSX.Element;
