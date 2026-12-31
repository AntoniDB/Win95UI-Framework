import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
export interface ToolbarProps extends HTMLAttributes<HTMLDivElement> {
}
export interface ToolButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
    icon?: ReactNode;
    label?: ReactNode;
    /** makes it a toggle button; true renders it sunken */
    pressed?: boolean;
    /** also names the button for screen readers when it is a string and there is no label */
    tooltip?: ReactNode;
}
export interface ToolbarSeparatorProps extends HTMLAttributes<HTMLDivElement> {
}
