// The Technical Supplements' parts lists, read from word positions: every page headed "REF DESCRIPTION VALUE …" uses
// the same column offsets from its REF heading, a different set in each manual.
// Usage: node src/parts.ts → content/technical-supplement/parts/ and content/vl-1000-supplement/parts/
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { citationTitle, publicationById } from '@ftdx5000/library/publications';
import type { Part, PartsList } from '../../library/src/parts.ts';
import { contentDir } from './content.ts';
import { openPdf, type Word } from './pdf.ts';

type Column = 'ref' | 'description' | 'value' | 'rating' | 'tolerance' | 'maker' | 'partNumber' | 'version' | 'lot' | 'side' | 'grid';
/** Where each column begins, in points from the left of the REF heading. */
export interface PartsFormat {
  columns: [Column, number][];
  /** Columns that move from page to page, placed from their own headings: [column, heading, offset from it]. */
  headed?: [Column, string, number][];
}
export const FTDX_PARTS: PartsFormat = {
  columns: [['ref', -12], ['description', 24], ['value', 115], ['rating', 165], ['tolerance', 203],
    ['maker', 232], ['partNumber', 340], ['version', 380], ['lot', 442], ['side', 462], ['grid', 484]],
};
/** The VL-1000's lists give no side or square; their "LAY ADR" column is headed but empty. */
export const VL_PARTS: PartsFormat = {
  columns: [['ref', -12], ['description', 20], ['value', 110], ['rating', 162], ['tolerance', 196], ['maker', 228],
    ['partNumber', 335], ['version', 390]],
  headed: [['lot', 'LOT.', -8]],
};
const REF = /^[A-Z]{1,3}\d{4}$/;

/** Words grouped into printed lines, top to bottom, each left to right. */
function lines(words: Word[]): Word[][] {
  const out: Word[][] = [];
  for (const w of [...words].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)) {
    const last = out.at(-1);
    if (last && Math.abs(last[0]!.y0 - w.y0) < 3) last.push(w);
    else out.push([w]);
  }
  return out.map((l) => l.sort((a, b) => a.x0 - b.x0));
}

export function parsePartsPage(words: Word[], page: number, format = FTDX_PARTS): { unit: string; parts: Part[]; skipped: string[] } {
  const all = lines(words);
  const text = (l: Word[]) => l.map((w) => w.text).join(' ');
  // "TRX Unit", sometimes set without the space ("RX-1Unit").
  const unit = text(all[0] ?? []).replace(/\s*Unit.*$/, '');
  const head = all.findIndex((l) => /^REF\.?$/.test(l[0]?.text ?? ''));
  const parts: Part[] = [], skipped: string[] = [];
  if (head < 0) return { unit, parts, skipped };
  const left = all[head]![0]!.x0;
  const columns: [Column, number][] = [...format.columns, ...(format.headed ?? []).flatMap(([column, heading, offset]): [Column, number][] => {
    const at = all[head]!.find((w) => w.text === heading);
    return at ? [[column, at.x0 - left + offset]] : [];
  })].sort((a, b) => a[1] - b[1]);
  for (const line of all.slice(head + 1)) {
    if (/Technical\s+Supplement/.test(text(line))) continue; // running footer
    const cells: Partial<Record<Column, string[]>> = {};
    for (const w of line) {
      const column = columns.filter(([, from]) => w.x0 - left >= from).at(-1)?.[0];
      if (column) (cells[column] ??= []).push(w.text);
    }
    const ref = cells.ref?.join('') ?? '';
    if (!REF.test(ref)) { skipped.push(text(line)); continue; }
    const part: Record<string, string | number> = { ref };
    for (const [column] of columns.slice(1)) if (cells[column]) part[column] = cells[column].join(' ');
    parts.push({ ...part, page } as unknown as Part);
  }
  return { unit, parts, skipped };
}

export const unitSlug = (unit: string): string => unit.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Each manual's lists: its PDF, its page count, its layout, and what keeps its units' addresses apart. */
const MANUALS = [
  { id: 'technical-supplement', pdf: 'yaesu_ftdx5000_sm.pdf', pages: 282, format: FTDX_PARTS, prefix: '' },
  // The amplifier has boards of the same names as the transceiver's.
  { id: 'vl-1000-supplement', pdf: 'vl1000_vp1000sm.pdf', pages: 132, format: VL_PARTS, prefix: 'vl-1000-' },
];

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const manual of MANUALS) {
    const pub = publicationById(manual.id)!;
    const pdf = openPdf({ pdf: manual.pdf, printedOffset: 0 });
    const units = new Map<string, { pages: number[]; parts: Part[] }>();
    const skipped: string[] = [];
    for (let page = 1; page <= manual.pages; page++) {
      const r = parsePartsPage(pdf.pageWords(page), page, manual.format);
      if (!r.parts.length) continue;
      const u = units.get(r.unit) ?? { pages: [], parts: [] };
      u.pages.push(page);
      u.parts.push(...r.parts);
      units.set(r.unit, u);
      skipped.push(...r.skipped.map((s) => `p.${page}: ${s}`));
    }
    const dir = join(contentDir(pub.id), 'parts');
    mkdirSync(dir, { recursive: true });
    for (const [unit, u] of units) {
      const slug = `${manual.prefix}${unitSlug(unit)}`;
      const list: PartsList = {
        id: `${pub.id}/parts-${slug}`,
        collection: pub.id,
        attribution: {
          author: pub.publisher,
          url: `/parts/${slug}`,
          title: `${pub.shortTitle} — ${unit} Unit Parts List`,
          container: { title: citationTitle(pub), url: `/library/${pub.id}` },
        },
        unit,
        ...u,
      };
      // One part per line, so a change shows as a readable diff.
      const { parts, ...head } = list;
      writeFileSync(join(dir, `${slug}.json`), `${JSON.stringify(head).slice(0, -1)},"parts":[\n${parts.map((p) => JSON.stringify(p)).join(',\n')}\n]}\n`);
      console.log(`${unit}: ${parts.length} rows from pp. ${u.pages[0]}–${u.pages.at(-1)}`);
    }
    console.log(`${pub.id}: ${[...units.values()].reduce((n, u) => n + u.parts.length, 0)} rows; ${skipped.length} lines without a reference:`);
    const kinds = new Map<string, number>();
    for (const s of skipped) { const k = s.replace(/^p\.\d+: /, '').replace(/\s+(C[SBP]|FR)\S+.*$/, ''); kinds.set(k, (kinds.get(k) ?? 0) + 1); }
    for (const [k, n] of [...kinds].sort((a, b) => b[1] - a[1])) console.log(`  ${n}× ${k}`);
  }
}
