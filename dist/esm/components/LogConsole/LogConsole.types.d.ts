import type { HTMLAttributes, ReactNode } from 'react';
export type LogLevel = 'info' | 'success' | 'warning' | 'error';
export interface LogEntryAction {
    id: string;
    label: ReactNode;
    disabled?: boolean;
}
export interface LogEntry {
    id: string;
    /** strings are shown as they are; dates and timestamps as local HH:MM:SS */
    time: string | number | Date;
    level: LogLevel;
    message: ReactNode;
    /** shown under the message when the entry is expanded */
    detail?: ReactNode;
    /** buttons at the end of the entry; each fires onAction(entry.id, action.id) */
    actions?: LogEntryAction[];
}
export type LogFilter = LogLevel[] | ((entry: LogEntry) => boolean);
export interface LogConsoleProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    entries: LogEntry[];
    onAction?: (entryId: string, actionId: string) => void;
    /** follow new entries, unless the user has scrolled up (default true) */
    autoScroll?: boolean;
    /** shows a clear button; emptying `entries` is up to you */
    onClear?: () => void;
    clearLabel?: ReactNode;
    /** levels to show, or a function that returns true for the entries to show */
    filter?: LogFilter;
}
