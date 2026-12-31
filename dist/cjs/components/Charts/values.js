"use strict";
/** Database values as numbers and dates, and how they are written. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatCategory = exports.formatTime = exports.axisFormat = exports.formatShare = exports.formatPlain = exports.formatNumber = exports.field = void 0;
exports.toNumber = toNumber;
exports.toTime = toTime;
/** Drivers give DECIMAL and BIGINT as text or bigint. null: there is nothing to draw. */
function toNumber(value) {
    if (typeof value === 'bigint')
        return Number(value);
    const n = typeof value === 'string' && value.trim() ? Number(value) : value;
    return typeof n === 'number' && Number.isFinite(n) ? n : null;
}
/** ms of a date, or of its text as databases write it */
function toTime(value) {
    if (typeof value === 'string') {
        const day = /^(\d{4})-(\d\d)-(\d\d)$/.exec(value.trim());
        // new Date('2024-01-15') is midnight in London: another day in America
        if (day)
            return new Date(+day[1], +day[2] - 1, +day[3]).getTime();
        const time = new Date(value.trim().replace(/^(\d{4}-\d\d-\d\d) /, '$1T').replace(/(:\d\d(?:\.\d+)?[+-]\d\d)$/, '$1:00')).getTime();
        return Number.isNaN(time) ? null : time;
    }
    const time = value instanceof Date ? value.getTime() : toNumber(value);
    return time === null || Number.isNaN(time) ? null : time;
}
const field = (row, key) => row[key];
exports.field = field;
const rounded = new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 });
const small = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 4 });
// 15 digits hide the noise of 0.1 + 0.2
const full = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 15 });
const plain = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 15, useGrouping: false });
const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumSignificantDigits: 4 });
const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 });
/** An average can have a dozen decimals: four are enough to read it. */
const formatNumber = (value) => (Math.abs(value) < 1 ? small : rounded).format(value);
exports.formatNumber = formatNumber;
const formatExact = (value) => full.format(value);
/** On the axis of the x: 2024 is usually a year, not 2,024. */
const formatPlain = (value) => plain.format(value);
exports.formatPlain = formatPlain;
const formatShare = (share) => percent.format(share);
exports.formatShare = formatShare;
/** For an axis: 200K once 200,000 is too long. All its labels use the same style. */
const axisFormat = (ticks, short = formatExact) => ticks.some((t) => Math.abs(t) >= 1e5) ? (value) => compact.format(value) : short;
exports.axisFormat = axisFormat;
const isMidnight = (d) => !(d.getHours() || d.getMinutes() || d.getSeconds() || d.getMilliseconds());
const formatTime = (time) => {
    const date = new Date(time);
    return isMidnight(date) ? date.toLocaleDateString() : date.toLocaleString();
};
exports.formatTime = formatTime;
/** Name of a bar or slice */
const formatCategory = (value) => {
    if (value === null || value === undefined)
        return 'NULL';
    return value instanceof Date ? (0, exports.formatTime)(value.getTime()) : String(value);
};
exports.formatCategory = formatCategory;
