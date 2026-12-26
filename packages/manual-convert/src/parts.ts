// The Technical Supplements' parts lists, read from word positions: every page headed "REF DESCRIPTION VALUE …" uses
// the same column offsets from its REF heading, a different set in each manual.
// The DMU-2000's runs its boards on from page to page, each headed "*** MEMORY-UNIT ***".
// Usage: node src/parts.ts → content/{technical-supplement,vl-1000-supplement,dmu-2000-supplement}/parts/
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
export const DMU_PARTS: PartsFormat = {
  columns: [['ref', -12], ['description', 26], ['value', 112], ['rating', 160], ['tolerance', 198], ['maker', 226],
    ['partNumber', 322], ['version', 374], ['lot', 420], ['side', 446], ['grid', 470]],
};
const REF = /^[A-Z]{1,3}\d{4}$/;
const BOARD = /^\*\*\* (.+)-UNIT \*\*\*$/;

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

/** A page whose boards are headed within the table, carrying on `current` from the page before. */
export function parseRunningPage(words: Word[], page: number, current: string, format: PartsFormat): { units: { unit: string; parts: Part[] }[]; current: string; skipped: string[] } {
  const units: { unit: string; parts: Part[] }[] = [], skipped: string[] = [];
  const head = lines(words).find((l) => /^REF\.?$/.test(l[0]?.text ?? ''));
  if (!head) return { units, current, skipped };
  let segment: Word[] = [];
  const flush = () => {
    const r = parsePartsPage([...head, ...segment], page, format);
    if (r.parts.length) units.push({ unit: current, parts: r.parts });
    // Without its title line, the heading row is the first line read: it is not a skipped one.
    skipped.push(...r.skipped);
    segment = [];
  };
  for (const line of lines(words)) {
    if (line[0]!.y0 <= head[0]!.y0 + 3) continue;
    const board = BOARD.exec(line.map((w) => w.text).join(' '))?.[1];
    if (board) { flush(); current = board; } else segment.push(...line);
  }
  flush();
  return { units, current, skipped };
}

export const unitSlug = (unit: string): string => unit.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Each manual's lists: its PDF, its page count, its layout, and what keeps its units' addresses apart. */
const MANUALS = [
  { id: 'technical-supplement', pdf: 'yaesu_ftdx5000_sm.pdf', pages: 282, format: FTDX_PARTS, prefix: '' },
  // The amplifier has boards of the same names as the transceiver's.
  { id: 'vl-1000-supplement', pdf: 'vl1000_vp1000sm.pdf', pages: 132, format: VL_PARTS, prefix: 'vl-1000-' },
  { id: 'dmu-2000-supplement', pdf: 'FT-2000_DMU-2000_serv_2006.pdf', pages: 21, format: DMU_PARTS, prefix: 'dmu-2000-', running: true },
];

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const manual of MANUALS) {
    const pub = publicationById(manual.id)!;
    const pdf = openPdf({ pdf: manual.pdf, printedOffset: 0 });
    const units = new Map<string, { pages: number[]; parts: Part[] }>();
    const skipped: string[] = [];
    let board = '';
    for (let page = 1; page <= manual.pages; page++) {
      let found: { unit: string; parts: Part[] }[], left: string[];
      if (manual.running) {
        const r = parseRunningPage(pdf.pageWords(page), page, board, manual.format);
        [found, left, board] = [r.units, r.skipped, r.current];
      } else {
        const r = parsePartsPage(pdf.pageWords(page), page, manual.format);
        [found, left] = [r.parts.length ? [r] : [], r.parts.length ? r.skipped : []];
      }
      for (const { unit, parts } of found) {
        const u = units.get(unit) ?? { pages: [], parts: [] };
        if (!u.pages.includes(page)) u.pages.push(page);
        u.parts.push(...parts);
        units.set(unit, u);
      }
      skipped.push(...left.map((s) => `p.${page}: ${s}`));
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
