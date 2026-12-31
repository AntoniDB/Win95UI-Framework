import type { HTMLAttributes, MouseEvent, ReactNode } from 'react';
export interface TreeNode {
    id: string;
    label: ReactNode;
    /** 16x16 image or SVG */
    icon?: ReactNode;
    children?: TreeNode[];
    /** shows the expand button before `children` is known, to load them in onToggle */
    hasChildren?: boolean;
    /** replaces the icon with an hourglass */
    loading?: boolean;
    defaultExpanded?: boolean;
}
export interface TreeViewProps extends Omit<HTMLAttributes<HTMLUListElement>, 'onSelect' | 'onToggle' | 'onContextMenu'> {
    nodes: TreeNode[];
    onSelect?: (id: string) => void;
    selectedId?: string;
    /** expanded nodes. Controlled: update it from onToggle */
    expandedIds?: string[];
    onToggle?: (id: string, expanded: boolean) => void;
    /** double click or Enter */
    onActivate?: (id: string) => void;
    /** right click or the menu key; call event.preventDefault() to show your own menu */
    onContextMenu?: (id: string, event: MouseEvent<HTMLDivElement>) => void;
}
