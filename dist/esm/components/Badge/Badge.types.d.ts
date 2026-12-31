import type { HTMLAttributes, ReactNode } from 'react';
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    /** look of the label; not used with `badgeContent` or `dot` */
    variant?: 'raised' | 'sunken';
    /** adds a button to remove the label; not used with `badgeContent` or `dot` */
    onDelete?: () => void;
    /** name of that button (default `Remove`) */
    deleteLabel?: string;
    /**
     * Counter on the corner of the children (an icon, a button). Passing the prop
     * is enough to turn the badge into a counter: without a value, only the
     * children are shown.
     */
    badgeContent?: ReactNode;
    /** bigger numbers are shown as `99+` (default 99) */
    max?: number;
    /** show the counter when it is 0 */
    showZero?: boolean;
    /** a small mark instead of a counter */
    dot?: boolean;
}
