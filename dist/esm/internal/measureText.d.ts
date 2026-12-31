import type { Win95Theme } from '../theme/index.js';
export type Measure = (text: string, bold?: boolean) => number;
/** Width of a text with the theme's font. Rough if there is no canvas (SSR, tests). */
export declare function createMeasure({ fontFamily, fontSize }: Win95Theme['typography'], size?: 'sm' | 'md'): Measure;
