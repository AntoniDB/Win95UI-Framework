import type { HTMLAttributes, ReactNode } from 'react';
export interface TransferListItem {
    id: string;
    label: string;
    icon?: ReactNode;
    /** stays in its list */
    disabled?: boolean;
}
export interface TransferListLabels {
    /** titles of the lists */
    available: string;
    chosen: string;
    add: string;
    addAll: string;
    remove: string;
    removeAll: string;
    moveUp: string;
    moveDown: string;
    search: string;
}
export interface TransferListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'children'> {
    items: TransferListItem[];
    /** ids of the list on the right, in its order */
    value?: string[];
    defaultValue?: string[];
    onChange?: (value: string[]) => void;
    /** adds a box to filter each list; "all" then means all the ones in view */
    searchable?: boolean;
    /** adds buttons to change the order of the list on the right */
    sortable?: boolean;
    /** of the lists (default 180) */
    height?: number | string;
    disabled?: boolean;
    labels?: Partial<TransferListLabels>;
}
