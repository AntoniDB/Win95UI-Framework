"use strict";
/** Pure size arithmetic of SplitPane. Every value is a % of the space shared by the panes. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeSizes = normalizeSizes;
exports.moveDivider = moveDivider;
exports.stepDivider = stepDivider;
exports.toggleTarget = toggleTarget;
exports.togglePane = togglePane;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
/** Scales sizes to add up to 100; falls back to equal parts if they do not match the panes. */
function normalizeSizes(sizes, count) {
    const total = sizes?.reduce((a, b) => a + b, 0) ?? 0;
    if (!sizes || sizes.length !== count || !(total > 0) || sizes.some((s) => !(s >= 0))) {
        return Array.from({ length: count }, () => 100 / count);
    }
    return sizes.map((s) => (s * 100) / total);
}
/**
 * Moves the divider between panes `index` and `index + 1` so the first one
 * measures `target`. Only those two panes change.
 */
function moveDivider(sizes, index, target, limits) {
    const total = sizes[index] + sizes[index + 1];
    const minA = limits.min[index];
    const minB = limits.min[index + 1];
    let a;
    if (limits.collapsible[index] && target < minA / 2)
        a = 0;
    else if (limits.collapsible[index + 1] && total - target < minB / 2)
        a = total;
    else if (minA + minB > total)
        return sizes; // no room to honour both minimums
    else
        a = clamp(target, minA, total - minB);
    if (a === sizes[index])
        return sizes;
    const next = [...sizes];
    next[index] = a;
    next[index + 1] = total - a;
    return next;
}
/** Like moveDivider, but a collapsed pane opens at its minimum instead of needing to pass half of it. */
function stepDivider(sizes, index, delta, limits) {
    const a = sizes[index];
    const b = sizes[index + 1];
    let target = a + delta;
    if (a === 0 && delta > 0)
        target = Math.max(limits.min[index], delta);
    if (b === 0 && delta < 0)
        target = a - Math.max(limits.min[index + 1], -delta);
    return moveDivider(sizes, index, target, limits);
}
/** Pane that Enter / double click on a divider collapses or restores, or -1. */
function toggleTarget(sizes, index, collapsible) {
    const pair = [index, index + 1].filter((i) => collapsible[i]);
    return pair.find((i) => sizes[i] === 0) ?? pair[0] ?? -1;
}
/** Collapses `pane`, or restores it to `restoreTo` if it is already collapsed. */
function togglePane(sizes, index, pane, restoreTo, limits) {
    const total = sizes[index] + sizes[index + 1];
    const size = sizes[pane] === 0 ? Math.max(restoreTo, limits.min[pane]) : 0;
    const a = clamp(pane === index ? size : total - size, 0, total);
    const next = [...sizes];
    next[index] = a;
    next[index + 1] = total - a;
    return next;
}
