// Finding things by the words that name them: whole words, in the manual's own capitals, outside [brackets].
import type { Category, Found } from './types.ts';

/** For names that are everywhere: once a section, out of tables, and not in lists of settings or legal notices. */
export const PROSE_ONLY = {
  once: 'section', tables: false,
  skip: ['about-this-manual', 'specifications', 'fcc-notice', 'declaration-of-conformity', 'menu-mode-using', 'menu-items-052-177']
    .map((slug) => `operating-manual/${slug}`),
} satisfies Partial<Category>;

const literal = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** `after` must follow the words for them to count; `before` or `notAfter`, if found beside them, rules them out. */
export function named(
  category: string, items: { id: string; words: string[] }[], when: { after?: RegExp; before?: RegExp; notAfter?: RegExp } = {},
): Category['find'] {
  const words = items.flatMap((item) => item.words.map((word) => ({ word, id: item.id })))
    .sort((a, b) => b.word.length - a.word.length);
  const idOf = new Map(words.map((w) => [w.word, w.id]));
  // Not inside a longer word or a hyphenated name, though "CW/AM" and "(SSB)" are whole words.
  const pattern = new RegExp(`(?<![\\w.μ-])(?:${words.map((w) => literal(w.word)).join('|')})(?![\\w]|[-.]\\w)`, 'g');
  return (plain) => {
    const found: Found[] = [];
    for (const m of plain.matchAll(pattern)) {
      const end = m.index + m[0].length;
      const bracketed = plain.lastIndexOf('[', m.index) > plain.lastIndexOf(']', m.index);
      if (bracketed || (when.after && !when.after.test(plain.slice(end))) || when.before?.test(plain.slice(0, m.index)) || when.notAfter?.test(plain.slice(end))) continue;
      found.push({ start: m.index, end, to: `${category}/${idOf.get(m[0])}` });
    }
    return { found, skipped: [] };
  };
}
