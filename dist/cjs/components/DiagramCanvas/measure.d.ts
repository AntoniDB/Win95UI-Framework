import type { Win95Theme } from '../../theme';
import type { Measure } from './geometry';
/** Width of a text with the theme's font. Rough if there is no canvas (SSR, tests). */
export declare function createMeasure({ fontFamily, fontSize }: Win95Theme['typography']): Measure;
