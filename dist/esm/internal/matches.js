const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Whether a text contains what was typed, no matter the case or the accents. */
export function createMatcher(query) {
    const wanted = plain(query.trim());
    return (text) => plain(text).includes(wanted);
}
