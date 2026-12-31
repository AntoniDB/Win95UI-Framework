"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pageEntries = pageEntries;
/**
 * Pages to show: the first, the last and the ones around the current one. The
 * number of entries does not change with the page, so the buttons stay in place.
 */
function pageEntries(page, count, siblings, boundaries) {
    // near an end, the window around the page grows towards the middle
    const start = Math.max(boundaries + 2, Math.min(page - siblings, count - boundaries - 1 - siblings * 2));
    const end = Math.min(count - boundaries - 1, Math.max(page + siblings, boundaries + 2 + siblings * 2));
    const range = (from, to) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
    const shown = [...range(1, boundaries), ...range(start, end), page, ...range(count - boundaries + 1, count)]
        .filter((p) => p >= 1 && p <= count)
        .sort((a, b) => a - b);
    const entries = [];
    let last = 0;
    for (const p of [...shown, count + 1]) {
        // a gap of one page takes the same room as the page
        if (p - last === 2)
            entries.push(p - 1);
        else if (p - last > 2)
            entries.push(p <= page ? 'gap-start' : 'gap-end');
        if (p > last && p <= count)
            entries.push(p);
        last = p;
    }
    return entries;
}
