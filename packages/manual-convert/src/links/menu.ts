// Menu items ("143 TUN DIAL STP"). Each has a heading of its own in the operating manual and a row in the menu list.
// A mention is a number and a name; where the manual prints a number that does not belong to the name, the name is
// followed and the reader is told.
import { linkText, type Block, type Place, type RefFact } from '@ftdx5000/corpus';
import type { ManualSection } from '@ftdx5000/library';
import { catFact } from './catalogue.ts';
import type { CatalogueEntry, Category, Found, Skipped } from './types.ts';

/** Ways the manual spells a name that its item's heading and menu-list row do not. */
export const SPELLINGS: Record<string, string[]> = {
  '079': ['F3E MICGAIN'],
  '096': ['RTTY OUT LEVEL'],
  '143': ['TUN DIAL STEP'],
  '151': ['TUNE MY BAND'],
  '170': ['TGEN BAIS'],
};

export const MENU_LIST_SECTIONS = ['operating-manual/menu-mode-using', 'operating-manual/menu-items-052-177'];
const FACT_LABELS = ['Group', 'Menu Function', 'Available Values', 'Default Setting'];
const plain = (s: string) => linkText(s).replace(/[¹²³⁴]/g, '').trim();

/** Every name an item goes by: its heading's, its menu-list row's and the known spellings. */
export function namesOf(e: CatalogueEntry): string[] {
  const listed = e.facts[0]?.label === 'Group' ? `${e.facts[0].value} ${e.facts[1]!.value}` : '';
  const names = [e.name.slice(4), listed.replace(/[¹²³⁴]/g, '').trim(), ...(SPELLINGS[e.id] ?? [])];
  return [...new Set(names.filter(Boolean))];
}

const CAT_MENU = 'command-tables-eu-ex';

function catMenu(sections: ManualSection[], id: string): RefFact[] {
  const cat = sections.find((s) => s.id === `cat-reference/${CAT_MENU}`);
  const row = cat?.blocks.flatMap((b) => (b.type === 'table' && b.header[0] === 'P1' ? b.rows : [])).find((r) => r[0] === id);
  return row ? [catFact(sections, `${CAT_MENU}#ex`, (heading) => `${heading}, P1 = ${id} (${linkText(row[1]!)})`)] : [];
}

function entries(sections: ManualSection[]): CatalogueEntry[] {
  const manual = sections.filter((s) => s.collection === 'operating-manual');
  const rows = new Map<string, RefFact[]>();
  for (const s of manual.filter((s) => MENU_LIST_SECTIONS.includes(s.id))) {
    let heading: { id: string; text: string } | undefined;
    const pages = new Set<number>(); // pages whose first table has been passed
    for (const b of s.blocks) {
      if (b.type === 'heading') heading = b;
      if (b.type !== 'table') continue;
      // The site gives the first table on each page the id `table-p<page>`: closer than the heading before it.
      const anchor = b.page !== undefined && !pages.has(b.page) ? `table-p${b.page}` : heading?.id ?? null;
      if (b.page !== undefined) pages.add(b.page);
      if (plain(b.header[0] ?? '') !== 'No.') continue;
      const at: Place = { section: s.id, anchor, heading: heading ? plain(heading.text) : null, page: b.page };
      for (const row of b.rows) {
        const facts = FACT_LABELS.map((label, i) => ({ label, value: linkText(row[i + 1]!), at }));
        // A marker in the row means its footnote is part of what the list says about the item.
        const markers = new Set(row.join('').match(/[¹²³⁴]/g));
        const notes = (b.footnotes ?? []).map(linkText).filter((f) => markers.has(f[0]!));
        rows.set(plain(row[0]!), [...facts, ...notes.map((value) => ({ label: 'Note', value, at }))]);
      }
    }
  }
  const found: CatalogueEntry[] = [];
  for (const s of manual) {
    for (const b of s.blocks) {
      const id = b.type === 'heading' ? /^menu-(\d{3})$/.exec(b.id)?.[1] : undefined;
      if (!id || b.type !== 'heading') continue;
      const name = plain(b.text);
      found.push({
        key: `menu/${id}`, category: 'menu', id, name,
        home: { section: s.id, anchor: b.id, heading: name, page: b.page },
        // Every item is set by the CAT command EX with its number: the CAT reference's table was read against the
        // operating manual's list, all 177 side by side.
        facts: [...(rows.get(id) ?? []), ...catMenu(sections, id)],
      });
    }
  }
  return found.sort((a, b) => a.id.localeCompare(b.id));
}

function find(text: string, items: CatalogueEntry[]): { found: Found[]; skipped: Skipped[] } {
  const names = items.flatMap((e) => namesOf(e).map((name) => ({ name, id: e.id })))
    .sort((a, b) => b.name.length - a.name.length);
  const found: Found[] = [];
  const skipped: Skipped[] = [];
  for (const m of text.matchAll(/(?<![\w.,#-])(\d{3}) /g)) {
    const printed = m[1]!;
    const rest = text.slice(m.index + m[0].length);
    const fits = names.filter((n) => rest.startsWith(n.name) && !/^[A-Za-z0-9]/.test(rest.slice(n.name.length)));
    const longest = fits.filter((n) => n.name.length === fits[0]!.name.length);
    const own = fits.find((n) => n.id === printed);
    const others = new Set(longest.map((n) => n.id));
    const match = own ?? (others.size === 1 ? longest[0] : undefined);
    if (!match) {
      const looks = /^[A-Z0-9]{3,4} [A-Z0-9][^”"\n.,;)]*/.exec(rest);
      if (looks) skipped.push({ text: `${printed} ${looks[0].trim()}`, reason: 'no item has this name' });
      continue;
    }
    found.push({
      start: m.index,
      end: m.index + m[0].length + match.name.length,
      to: `menu/${match.id}`,
      ...(match.id === printed ? {} : { note: `The manual prints ${printed}; the item with this name is ${match.id} (site note).` }),
    });
  }
  for (const m of text.matchAll(/#\d{3}/g)) skipped.push({ text: m[0], reason: 'number without a name' });
  return { found, skipped };
}

/** In the menu list, each row's number leads to that item. */
function fixed(section: ManualSection, block: Block): { slot: string; to: string }[] {
  if (!MENU_LIST_SECTIONS.includes(section.id) || block.type !== 'table' || plain(block.header[0] ?? '') !== 'No.') return [];
  return block.rows.map((row, r) => ({ slot: `rows.${r}.0`, to: `menu/${plain(row[0]!)}` }));
}

export const menu: Category = { id: 'menu', entries, find, fixed };
