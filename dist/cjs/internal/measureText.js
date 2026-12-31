"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMeasure = createMeasure;
/** Width of a text with the theme's font. Rough if there is no canvas (SSR, tests). */
function createMeasure({ fontFamily, fontSize }, size = 'md') {
    const context = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
    const cache = new Map();
    return (text, bold = false) => {
        if (!context)
            return text.length * 7;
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
