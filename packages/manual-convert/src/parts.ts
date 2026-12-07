// The Technical Supplement's parts lists, read from word positions: every page headed "REF DESCRIPTION VALUE …" uses
// the same column offsets from its REF heading. Usage: node src/parts.ts → content/technical-supplement/parts/
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { citationTitle, publicationById } from '@ftdx5000/library/publications';
import type { Part, PartsList } from '../../library/src/parts.ts';
import { contentDir } from './content.ts';
import { openPdf, type Word } from './pdf.ts';

type Column = 'ref' | 'description' | 'value' | 'rating' | 'tolerance' | 'maker' | 'partNumber' | 'version' | 'lot' | 'side' | 'grid';
/** Where each column begins, in points from the left of the REF heading. */
const COLUMNS: [Column, number][] = [['ref', -12], ['description', 24], ['value', 115], ['rating', 165], ['tolerance', 203],
  ['maker', 232], ['partNumber', 340], ['version', 380], ['lot', 442], ['side', 462], ['grid', 484]];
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

export function parsePartsPage(words: Word[], page: number): { unit: string; parts: Part[]; skipped: string[] } {
  const all = lines(words);
  const text = (l: Word[]) => l.map((w) => w.text).join(' ');
  // "TRX Unit", sometimes set without the space ("RX-1Unit").
  const unit = text(all[0] ?? []).replace(/\s*Unit.*$/, '');
  const head = all.findIndex((l) => l[0]?.text === 'REF');
  const parts: Part[] = [], skipped: string[] = [];
  if (head < 0) return { unit, parts, skipped };
  const left = all[head]![0]!.x0;
  for (const line of all.slice(head + 1)) {
    if (/Technical\s+Supplement/.test(text(line))) continue; // running footer
    const cells: Partial<Record<Column, string[]>> = {};
    for (const w of line) {
      const column = COLUMNS.filter(([, from]) => w.x0 - left >= from).at(-1)?.[0];
      if (column) (cells[column] ??= []).push(w.text);
    }
    const ref = cells.ref?.join('') ?? '';
    if (!REF.test(ref)) { skipped.push(text(line)); continue; }
    const part: Record<string, string | number> = { ref };
    for (const [column] of COLUMNS.slice(1)) if (cells[column]) part[column] = cells[column].join(' ');
    parts.push({ ...part, page } as unknown as Part);
  }
  return { unit, parts, skipped };
}

export const unitSlug = (unit: string): string => unit.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

if (import.meta.url === `file://${process.argv[1]}`) {
  const pub = publicationById('technical-supplement')!;
  const pdf = openPdf({ pdf: 'yaesu_ftdx5000_sm.pdf', printedOffset: 0 });
  const units = new Map<string, { pages: number[]; parts: Part[] }>();
  const skipped: string[] = [];
  for (let page = 1; page <= 282; page++) {
    const r = parsePartsPage(pdf.pageWords(page), page);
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
    const slug = unitSlug(unit);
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
  console.log(`${[...units.values()].reduce((n, u) => n + u.parts.length, 0)} rows; ${skipped.length} lines without a reference:`);
  const kinds = new Map<string, number>();
  for (const s of skipped) { const k = s.replace(/^p\.\d+: /, '').replace(/\s+(C[SBP]|FR)\S+.*$/, ''); kinds.set(k, (kinds.get(k) ?? 0) + 1); }
  for (const [k, n] of [...kinds].sort((a, b) => b[1] - a[1])) console.log(`  ${n}× ${k}`);
}
