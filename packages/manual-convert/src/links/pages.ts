// Page references ("see page 122"). The destination is where that printed page begins, so there is no entry, summary or
// page of gathered information: each reference is a link of its own, and every one is linked.
import type { ManualSection } from '@ftdx5000/library';
import type { Category, Found, Skipped } from './types.ts';

const REFERENCE = /\b[Pp]ages? (\d+)(?: and (\d+))?/g;
// A page of some other work: "page 5 of the DMU-2000 manual", "the FH-2 manual, page 3". "This manual" is ours.
const NAMED_AFTER = /^\s+(?:of|in)\s+the\s+[^.;]*?\bmanual\b/i;
const NAMED_BEFORE = /(?<!\bthis )\bmanual(?:,| on)\s+$/i;

export function pageReferences(sections: ManualSection[]): Category {
  // The first section of each publication, in reading order, with anything printed on each of its pages.
  const home = new Map<string, string>();
  for (const s of sections) {
    for (const b of s.blocks) {
      const page = `${s.collection} ${b.page}`;
      if (b.page !== undefined && !home.has(page)) home.set(page, s.id);
    }
  }

  return {
    id: 'page',
    entries: () => [],
    find(plain, _entries, context) {
      const publication = context.section.split('/')[0]!;
      const found: Found[] = [];
      const skipped: Skipped[] = [];
      for (const m of plain.matchAll(REFERENCE)) {
        const [words, first, second] = m;
        const end = m.index + words.length;
        if (NAMED_AFTER.test(plain.slice(end)) || NAMED_BEFORE.test(plain.slice(0, m.index))) {
          skipped.push({ text: words, reason: 'another publication’s page' });
          continue;
        }
        // "pages 11 and 12" is two links: "pages 11" and "12".
        const refs = second === undefined
          ? [{ start: m.index, end, page: Number(first) }]
          : [{ start: m.index, end: end - ' and '.length - second.length, page: Number(first) },
            { start: end - second.length, end, page: Number(second) }];
        for (const { start, end, page } of refs) {
          const section = home.get(`${publication} ${page}`);
          if (!section) { skipped.push({ text: plain.slice(start, end), reason: 'no section has this page' }); continue; }
          found.push({ start, end, to: `page/${page}`, href: `/library/${section}#page-${page}` });
        }
      }
      return { found, skipped };
    },
  };
}
