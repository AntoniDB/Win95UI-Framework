import type { Win95Theme } from '../../theme/index.js';
import type { Measure } from './geometry.js';
/** Width of a text with the theme's font. Rough if there is no canvas (SSR, tests). */
export declare function createMeasure({ fontFamily, fontSize }: Win95Theme['typography']): Measure;
