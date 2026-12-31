"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMatcher = createMatcher;
const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Whether a text contains what was typed, no matter the case or the accents. */
function createMatcher(query) {
    const wanted = plain(query.trim());
    return (text) => plain(text).includes(wanted);
}
