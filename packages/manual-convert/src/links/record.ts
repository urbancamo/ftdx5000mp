// The link record: for every section of the publications listed in LINKED, which characters of which text point at which entry.
// The content is only read. The rules here are the same for every category: a missing link is better than a wrong one.
import { linkText, parseInline, slotsOf, type Inline, type InlineNode, type LinkSpan, type Place, type RefEntry, type SectionLinks } from '@ftdx5000/corpus';
import type { ManualSection } from '@ftdx5000/library';
import type { Exception } from './exceptions.ts';
import type { Category } from './types.ts';

export interface LinkBuild {
  entries: RefEntry[];
  sections: Record<string, SectionLinks>;
  /** One line per link, in reading order. */
  report: string[];
  /** What looked like a reference and was left alone, and why. */
  skipped: string[];
}

/** “USB” beside “LSB” is the upper sideband. */
const SIDEBAND = /USB(\/| or |, )LSB|LSB(\/| or |, )USB/;

/**
 * The publications that get links. The names are always the transceiver's. A publication about something else names
 * it as `itself`: that is not linked to, and as it has jacks of its own, a jack is only linked where the text says it
 * is the transceiver's.
 */
export const LINKED: Record<string, { itself?: string; computer?: true }> = {
  'operating-manual': {},
  'technical-supplement': {},
  'station-monitor': { itself: 'accessory/sm-5000' },
  // No catalogue entry: no other publication names the SCU-17, so it has nothing to gather. `itself` still holds its
  // own jacks back.
  'scu-17': { itself: 'accessory/scu-17' },
  'dmu-2000': { itself: 'accessory/dmu-2000' },
  // microHAM's keyers, which no other publication names. Their front panels, jacks and settings are their own.
  // They are computer interfaces too (`computer`): “USB” there is the bus unless it is written beside “LSB”.
  'micro-keyer-ii': { itself: 'accessory/micro-keyer-ii', computer: true },
  'micro-keyer-iii': { itself: 'accessory/micro-keyer-iii', computer: true },
  // The VL-1000 amplifier, its power supply and its service manual: their switches, jacks and displays are their own.
  'vl-1000': { itself: 'accessory/vl-1000' },
  'vp-1000': { itself: 'accessory/vl-1000' },
  'vl-1000-supplement': { itself: 'accessory/vl-1000' },
};
const TRANSCEIVERS_JACK = /^ jacks? on the FTDX5000/;

/** The character ranges of the text's unbroken runs, and of its display icons, which can only be linked whole. */
function leaves(src: Inline): { text: [number, number][]; code: [number, number][] } {
  const out: { text: [number, number][]; code: [number, number][] } = { text: [], code: [] };
  let at = 0;
  const walk = (nodes: InlineNode[]) => {
    for (const n of nodes) {
      if ('children' in n) { walk(n.children); continue; }
      const length = n.kind === 'br' ? 1 : n.text.length;
      if (n.kind === 'text' || n.kind === 'code') out[n.kind].push([at, at + length]);
      at += length;
    }
  };
  walk(parseInline(src));
  return out;
}

export function buildLinks(sections: ManualSection[], categories: Category[], exceptions: Exception[]): LinkBuild {
  const catalogue = categories.map((c) => ({ category: c, items: c.entries(sections) }));
  const entries = new Map<string, RefEntry>(catalogue.flatMap((c) => c.items).map((e) => [e.key, { ...e, mentions: [] }]));
  const used = new Set<Exception>();
  const build: LinkBuild = { entries: [...entries.values()], sections: {}, report: [], skipped: [] };

  for (const section of sections.filter((s) => s.collection in LINKED)) {
    const { itself, computer } = LINKED[section.collection]!;
    const links: SectionLinks = {};
    let anchor: string | null = null;
    let heading: string | null = null;
    const inSection = new Set<string>(); // entries already linked in this section
    const chain: { id: string; level: number }[] = []; // the headings the current block sits under

    section.blocks.forEach((block, index) => {
      if (block.type === 'heading') {
        anchor = block.id;
        while (chain.length && chain.at(-1)!.level >= block.level) chain.pop();
        chain.push({ id: block.id, level: block.level });
        heading = linkText(block.text);
      }
      const where = `${section.id} p${block.page ?? '?'}`;
      const place: Place = { section: section.id, anchor, heading, page: block.page };
      const add = (slot: string, span: LinkSpan) => {
        (links[`${index}:${slot}`] ??= []).push(span);
        build.report.push(`${where} “${span.text}” -> ${span.to}${span.note ? ` (${span.note})` : ''}`);
      };
      const fixed = new Map(categories.flatMap((c) => c.fixed?.(section, block) ?? []).map((f) => [f.slot, f.to]));

      for (const { slot, text } of slotsOf(block)) {
        const plain = linkText(text);
        const own = fixed.get(slot);
        if (own !== undefined) {
          if (entries.has(own)) { add(slot, { start: 0, end: plain.length, text: plain, to: own }); inSection.add(own); }
          continue;
        }
        const runs = leaves(text);
        const found = catalogue.flatMap(({ category, items }) => {
          if (category.skip?.includes(section.id) || (category.tables === false && block.type === 'table')) return [];
          const result = category.find(plain, items, { section: section.id, code: runs.code });
          build.skipped.push(...result.skipped.map((s) => `${where} “${s.text}”: ${s.reason}`));
          return result.found.map((f) => ({ ...f, once: category.once }));
          // Where two start together the longer wins, then the category listed first (the sort keeps their order).
        }).sort((a, b) => a.start - b.start || b.end - a.end);

        let after = 0;
        for (const f of found) {
          if (f.start < after) continue; // overlaps an earlier match
          after = f.end;
          const words = plain.slice(f.start, f.end);
          const exception = exceptions.find((x) =>
            x.section === section.id && x.text === words && (x.under === undefined || x.under === anchor));
          if (exception) used.add(exception);
          if (exception?.action === 'suppress') continue;
          const whole = runs.text.some(([a, b]) => f.start >= a && f.end <= b)
            || runs.code.some(([a, b]) => f.start === a && f.end === b);

          // A direct link has nothing to gather: no entry, no mention, and every one is linked.
          if (f.href !== undefined) {
            if (exception) throw new Error(`exception cannot redirect ${section.id} “${words}”`);
            if (!whole) { build.skipped.push(`${where} “${words}”: split by formatting`); continue; }
            add(slot, { start: f.start, end: f.end, text: words, to: f.to, href: f.href });
            continue;
          }
          const to = exception ? exception.action.to : f.to;
          const note = exception ? undefined : f.note;
          if (itself && (to === itself || (to.startsWith('connector/') && !TRANSCEIVERS_JACK.test(plain.slice(f.end))))) continue;

          if (computer && words === 'USB' && !SIDEBAND.test(plain.slice(Math.max(0, f.start - 7), f.end + 7))) continue;

          const entry = entries.get(to);
          if (!entry) { build.skipped.push(`${where} “${words}”: no entry ${to}`); continue; }
          // Its own description: that heading and everything under it (the whole section, if it has no heading).
          const own = [entry.home, ...(entry.also ?? [])]
            .some((d) => d.section === section.id && (d.anchor === null || chain.some((h) => h.id === d.anchor)));
          // The words under it are already about the thing; the heading itself leads on to everything else about it.
          const title = block.type === 'heading';
          if (own && !title) continue;
          if (!whole) { build.skipped.push(`${where} “${words}”: split by formatting`); continue; }

          if (!own && !entry.mentions.some((m) => m.section === section.id && m.anchor === anchor)) entry.mentions.push(place);
          // Every mention is a link; only ordinary words (features, modes) are linked once a section, headings aside.
          if (!title) {
            if (f.once === 'section' && inSection.has(to)) continue;
            inSection.add(to);
          }
          add(slot, { start: f.start, end: f.end, text: words, to, ...(note ? { note } : {}) });
        }
      }
    });
    if (Object.keys(links).length) build.sections[section.id] = links;
  }

  const unused = exceptions.find((x) => !used.has(x));
  if (unused) throw new Error(`exception matches nothing: ${unused.section} “${unused.text}”`);
  return build;
}

/** Everything the build writes, by path under packages/library. Kept outside `content/`, where every JSON is a section. */
export function generatedFiles(build: LinkBuild): Record<string, string> {
  const ids = Object.keys(build.sections);
  const lines = (values: unknown[]) => `[\n${values.map((v) => `  ${JSON.stringify(v)}`).join(',\n')}\n]\n`;
  return {
    'links/entries.json': lines(build.entries),
    'links/report.txt': `${build.report.join('\n')}\n`,
    ...Object.fromEntries(ids.map((id) => [`links/${id}.json`, `${JSON.stringify(build.sections[id], null, 1)}\n`])),
    'src/links.generated.ts': [
      '// Generated by packages/manual-convert/src/build-links.ts — do not edit.',
      '// No import attributes: see the note on the outline\'s loaders in build-index.ts.',
      "export const ENTRIES_LOADER = (): Promise<{ default: unknown }> => import('../links/entries.json');",
      '',
      'export const LINK_LOADERS: Record<string, () => Promise<{ default: unknown }>> = {',
      ...ids.map((id) => `  '${id}': () => import('../links/${id}.json'),`),
      '};',
      '',
    ].join('\n'),
  };
}
