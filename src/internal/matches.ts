const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Whether a text contains what was typed, no matter the case or the accents. */
export function createMatcher(query: string): (text: string) => boolean {
  const wanted = plain(query.trim());
  return (text) => plain(text).includes(wanted);
}
