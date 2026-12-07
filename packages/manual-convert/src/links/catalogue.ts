// Catalogues written by hand: each thing, and the headings where the library describes it.
import { linkText, type Place, type RefFact } from '@ftdx5000/corpus';
import type { ManualSection } from '@ftdx5000/library';
import type { CatalogueEntry } from './types.ts';

/** One thing. `at` and `cat` name places as `<section slug>` or `<section slug>#<heading id>`. */
export interface Item { id: string; name: string; at: string[]; cat?: string[] }

/** The place a reference names. A catalogue that points at a heading which is not there stops the build. */
export function placeOf(sections: ManualSection[], ref: string, publication = 'operating-manual'): Place {
  const [slug, anchor] = ref.split('#');
  const section = sections.find((s) => s.id === `${publication}/${slug}`);
  const block = anchor ? section?.blocks.find((b) => b.type === 'heading' && b.id === anchor) : section?.blocks[0];
  if (!section || !block) throw new Error(`catalogue points at nothing: ${publication}/${ref}`);
  return {
    section: section.id, anchor: anchor ?? null,
    heading: anchor && block.type === 'heading' ? linkText(block.text) : null, page: block.page,
  };
}

/** The CAT command whose heading is `<slug>#<id>` in the CAT reference, as a fact. */
export function catFact(sections: ManualSection[], ref: string, value?: (heading: string) => string): RefFact {
  const at = placeOf(sections, ref, 'cat-reference');
  return { label: 'CAT command', value: value ? value(at.heading!) : at.heading!, at };
}

export function entriesOf(category: string, items: Item[], sections: ManualSection[]): CatalogueEntry[] {
  return items.map((item) => {
    const [home, ...also] = item.at.map((ref) => placeOf(sections, ref));
    return {
      key: `${category}/${item.id}`, category, id: item.id, name: item.name, home: home!,
      ...(also.length ? { also } : {}),
      facts: (item.cat ?? []).map((ref) => catFact(sections, ref)),
    };
  });
}
