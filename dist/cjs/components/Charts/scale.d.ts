/** Marks of the axes at round values. */
export interface Ticks {
    lo: number;
    hi: number;
    at: number[];
}
/** Limits of some numbers. null if there are none. */
export declare function extent(values: Iterable<number | null>): [number, number] | null;
/** Start at zero unless that would flatten the data, as spreadsheets do. */
export declare function withZero([lo, hi]: [number, number]): [number, number];
/**
 * About `count` marks. `lo` and `hi` are the marks around the data. With
 * `isWhole` there are no fractions: half an order makes no sense.
 */
export declare function numberTicks(lo: number, hi: number, count: number, isWhole?: boolean): Ticks;
export interface TimeTicks {
    at: number[];
    format: (time: number) => string;
}
/** Marks at round local times: midnights, first days of a month... */
export declare function timeTicks(lo: number, hi: number, count: number): TimeTicks;
/** Position of the value closest to `target`, in an ascending list. */
export declare function nearest(sorted: ArrayLike<number>, target: number): number;
