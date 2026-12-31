"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseNumber = parseNumber;
exports.decimalsOf = decimalsOf;
exports.round = round;
const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
/**
 * Number in a text with either a comma or a point for the decimals. With both,
 * or with several of one, the others separate thousands. undefined: not a number.
 */
function parseNumber(text) {
    let plain = text.replace(/\s/g, '');
    const separators = plain.match(/[.,]/g) ?? [];
    const last = separators[separators.length - 1];
    const isRepeated = separators.filter((s) => s === last).length > 1;
    if (separators.length > 1) {
        // 1.234.567 has no decimals; 1.234,5 does
        if (isRepeated && separators.some((s) => s !== last))
            return undefined;
        const decimals = isRepeated ? -1 : plain.lastIndexOf(last);
        plain = Array.from(plain, (ch, i) => (i === decimals ? '.' : ch === '.' || ch === ',' ? '' : ch)).join('');
    }
    else
        plain = plain.replace(',', '.');
    if (!NUMBER.test(plain))
        return undefined;
    const value = Number(plain);
    return Number.isFinite(value) ? value : undefined;
}
function decimalsOf(value) {
    const [digits, exponent = '0'] = String(value).split('e');
    return Math.max(0, (digits.split('.')[1]?.length ?? 0) - Number(exponent));
}
/** Rounds as people do: 1.005 is 1.01, although its binary form is a bit below. */
function round(value, decimals) {
    const text = String(Math.abs(value));
    if (text.includes('e'))
        return Number(value.toFixed(Math.min(100, decimals)));
    return Math.sign(value) * Number(`${Math.round(Number(`${text}e${decimals}`))}e-${decimals}`) + 0; // + 0: never -0
}
