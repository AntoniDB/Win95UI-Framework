import type { HTMLAttributes, ReactNode } from 'react';
export interface PaginationLabels {
    navigation: string;
    previous: string;
    next: string;
    /** name of a page button, and the current page when the total is not known */
    page: (page: number) => string;
    pageSize: string;
    /** rows in view, with `total` */
    range: (from: number, to: number, total: number) => ReactNode;
}
export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    /** from 1 */
    page?: number;
    defaultPage?: number;
    onPageChange?: (page: number) => void;
    /** number of pages. If you know the number of rows, use `total` instead */
    count?: number;
    /** number of rows */
    total?: number;
    pageSize?: number;
    defaultPageSize?: number;
    /** adds a list to choose the page size */
    pageSizeOptions?: number[];
    /** it is followed by `onPageChange` if the first row in view is now in another page */
    onPageSizeChange?: (pageSize: number) => void;
    /** without `count` or `total`: whether there is another page (default true) */
    hasNextPage?: boolean;
    /** pages at each side of the current one (default 1) */
    siblingCount?: number;
    /** pages at the start and at the end (default 1) */
    boundaryCount?: number;
    disabled?: boolean;
    labels?: Partial<PaginationLabels>;
}
