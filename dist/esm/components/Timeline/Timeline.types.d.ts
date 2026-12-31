import type { HTMLAttributes, ReactNode } from 'react';
export type TimelineStatus = 'info' | 'success' | 'warning' | 'error';
export interface TimelineItem {
    id: string;
    title: ReactNode;
    time?: ReactNode;
    content?: ReactNode;
    /** instead of the mark */
    icon?: ReactNode;
    /** colour of the mark */
    status?: TimelineStatus;
}
export interface TimelineProps extends Omit<HTMLAttributes<HTMLOListElement>, 'children'> {
    /** in the order they are shown */
    items: TimelineItem[];
    /** `alternate` puts each item at a different side of the line (default `left`) */
    align?: 'left' | 'alternate';
    /** names of the statuses for screen readers */
    labels?: Partial<Record<TimelineStatus, string>>;
}
