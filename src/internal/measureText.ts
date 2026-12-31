import type { Win95Theme } from '../theme';

export type Measure = (text: string, bold?: boolean) => number;

/** Width of a text with the theme's font. Rough if there is no canvas (SSR, tests). */
export function createMeasure({ fontFamily, fontSize }: Win95Theme['typography'], size: 'sm' | 'md' = 'md'): Measure {
  const context = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  const cache = new Map<string, number>();
  return (text, bold = false) => {
    if (!context) return text.length * 7;
    const key = `${bold ? 'b' : 'n'}${text}`;
    let width = cache.get(key);
    if (width === undefined) {
      context.font = `${bold ? 'bold ' : ''}${fontSize[size]} ${fontFamily}`;
      width = context.measureText(text).width;
      cache.set(key, width);
    }
    return width;
  };
}
