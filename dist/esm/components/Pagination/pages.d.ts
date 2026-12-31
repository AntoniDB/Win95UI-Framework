export type PageEntry = number | 'gap-start' | 'gap-end';
/**
 * Pages to show: the first, the last and the ones around the current one. The
 * number of entries does not change with the page, so the buttons stay in place.
 */
export declare function pageEntries(page: number, count: number, siblings: number, boundaries: number): PageEntry[];
