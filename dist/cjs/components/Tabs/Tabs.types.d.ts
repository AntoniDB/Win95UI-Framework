import type { HTMLAttributes, ReactNode } from 'react';
export interface TabItem {
    id: string;
    label: ReactNode;
    content: ReactNode;
    disabled?: boolean;
    /** shows an X; the tab also closes with middle click and Delete */
    closable?: boolean;
    /** marks unsaved changes */
    dirty?: boolean;
}
export interface TabsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
    tabs: TabItem[];
    value?: string;
    defaultValue?: string;
    onChange?: (id: string) => void;
    /** the user asked to close a tab; removing it from `tabs` is up to you */
    onClose?: (id: string) => void;
    /** shows a "+" button after the tabs */
    onAdd?: () => void;
    /** take the full height of the container, with the panel filling the rest */
    fill?: boolean;
    /** keep the content of inactive tabs mounted (hidden) so it does not lose its state */
    keepMounted?: boolean;
}
