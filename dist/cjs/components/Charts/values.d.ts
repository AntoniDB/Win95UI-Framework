/** Database values as numbers and dates, and how they are written. */
/** Drivers give DECIMAL and BIGINT as text or bigint. null: there is nothing to draw. */
export declare function toNumber(value: unknown): number | null;
/** ms of a date, or of its text as databases write it */
export declare function toTime(value: unknown): number | null;
export declare const field: (row: object, key: string) => unknown;
/** An average can have a dozen decimals: four are enough to read it. */
export declare const formatNumber: (value: number) => string;
/** On the axis of the x: 2024 is usually a year, not 2,024. */
export declare const formatPlain: (value: number) => string;
export declare const formatShare: (share: number) => string;
/** For an axis: 200K once 200,000 is too long. All its labels use the same style. */
export declare const axisFormat: (ticks: number[], short?: (value: number) => string) => (value: number) => string;
export declare const formatTime: (time: number) => string;
/** Name of a bar or slice */
export declare const formatCategory: (value: unknown) => string;
