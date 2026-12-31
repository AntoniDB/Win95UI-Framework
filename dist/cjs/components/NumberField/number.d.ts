/**
 * Number in a text with either a comma or a point for the decimals. With both,
 * or with several of one, the others separate thousands. undefined: not a number.
 */
export declare function parseNumber(text: string): number | undefined;
export declare function decimalsOf(value: number): number;
/** Rounds as people do: 1.005 is 1.01, although its binary form is a bit below. */
export declare function round(value: number, decimals: number): number;
