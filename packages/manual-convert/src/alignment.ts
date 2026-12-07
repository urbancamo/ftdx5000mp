// The Technical Supplement's alignment chapter (pp. 17–44), built from the PDF's own words and their positions, so that
// no setting is retyped: two columns a page, headings told apart by size, checkbox bullets, ruled tables, figures cut
// out. Usage: node src/alignment.ts → content/technical-supplement/alignment-*.json (never over a reviewed section)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Attribution, Block } from '@ftdx5000/corpus';
import { contentDir } from './content.ts';
import { openPdf, type Word } from './pdf.ts';
import { TS_SECTIONS, printedPages } from './sections.ts';

export type Box = [x0: number, y0: number, x1: number, y1: number];
export interface Figure { box: Box; name?: string; alt?: string; caption?: string }

const BULLET = /^[\u0001-\u001f\uf000-\uf0ff❐]$/;
const COLUMN = { even: { split: 297, margins: [28, 306], right: [277, 555] }, odd: { split: 325, margins: [57, 334], right: [306, 584] } };

interface Line { words: Word[]; x: number; end: number; y: number; h: number; tall: number; text: string }

/** Join a line's words; fragments set tight against each other (small capitals) are one word. */
function textOf(words: Word[]): string {
  return words.reduce((s, w, i) => s + (i && w.x0 - words[i - 1]!.x1 > 0.8 ? ' ' : '') + w.text, '');
}

function linesOf(words: Word[]): Line[] {
  const rows: Word[][] = [];
  for (const w of [...words].sort((a, b) => a.y1 - b.y1 || a.x0 - b.x0)) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0]!.y1 - w.y1) < 2.5) row.push(w);
    else rows.push([w]);
  }
  return rows.map((row) => {
    row.sort((a, b) => a.x0 - b.x0);
    const body = BULLET.test(row[0]!.text) ? row.slice(1) : row;
    return {
      words: row, x: row[0]!.x0, end: row.at(-1)!.x1, y: row[0]!.y1, text: textOf(body),
      h: Math.min(...(body.length ? body : row).map((w) => w.y1 - w.y0)),
      // The size of the line's capitals: small capitals ("IDD") are shorter than the heading they are in.
      tall: Math.max(...(body.length ? body : row).map((w) => w.y1 - w.y0)),
    };
  });
}

/** Rejoin a wrapped line: a word divided by a hyphen is closed up; "(VFO-" + "B)" keeps its hyphen. */
function wrap(before: string, after: string): string {
  // "counter-clockwise" is printed with its hyphen, so a line break there does not remove it.
  if (/[a-z]-$/.test(before) && /^[a-z]/.test(after) && !/counter-$/.test(before)) return before.slice(0, -1) + after;
  return /[-/]$/.test(before) ? before + after : `${before} ${after}`;
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const KEEP = /^(VFO-[AB]|RF|DC|AC|AF|SWR|PO|ALC|ALC-METER|VF|VR|J1020)$/;
const titleCase = (s: string) => s.split(' ').map((w) => (KEEP.test(w) ? w.replace('METER', 'meter') : w.charAt(0) + w.slice(1).toLowerCase())).join(' ');

/** A ruled table's words: columns are the gaps no body word crosses; the first line is the header. */
export function tableFrom(words: Word[]): { header: string[]; rows: string[][] } {
  const [head, ...body] = linesOf(words);
  const spans: [number, number][] = [];
  for (const w of body.flatMap((l) => l.words).sort((a, b) => a.x0 - b.x0)) {
    const last = spans.at(-1);
    if (last && w.x0 - last[1] < 4) last[1] = Math.max(last[1], w.x1);
    else spans.push([w.x0, w.x1]);
  }
  const column = (w: Word) => {
    const mid = (w.x0 + w.x1) / 2;
    const distance = ([a, b]: [number, number]) => Math.max(a - mid, mid - b, 0);
    return spans.reduce((best, s, i) => (distance(s) < distance(spans[best]!) ? i : best), 0);
  };
  const cells = (l: Line) => spans.map((_, i) => textOf(l.words.filter((w) => column(w) === i)));
  return { header: cells(head!).map(titleCase), rows: body.map(cells) };
}

/** A table with merged or two-level cells, whose columns have to be given: `columns` are their left edges. */
export interface Chart {
  box: Box; header: string[]; columns: number[];
  /** Words that mark a line as a row. */
  key: RegExp;
  /** A label printed once beside each run of `size` rows, sideways, and so given here. */
  group?: { size: number; labels: string[] };
}

export function chartTable(words: Word[], chart: Chart): { header: string[]; rows: string[][] } {
  const edges = chart.columns;
  const rows = linesOf(words.filter((w) => inside(w, chart.box) && w.x0 >= edges[0]!))
    .filter((l) => l.words.some((w) => chart.key.test(w.text)))
    .map((l) => edges.map((from, i) => textOf(l.words.filter((w) => w.x0 >= from && w.x0 < (edges[i + 1] ?? Infinity)))));
  const { group } = chart;
  return { header: chart.header, rows: group ? rows.map((r, i) => [i % group.size ? '' : group.labels[i / group.size]!, ...r]) : rows };
}

const inside = (w: Word, [x0, y0, x1, y1]: Box) => {
  const x = (w.x0 + w.x1) / 2, y = (w.y0 + w.y1) / 2;
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
};

/** One page's blocks in reading order (left column, right column); a figure follows its column, or ends the page. */
export function convertPage(all: Word[], page: number, figures: Figure[] = [], captions: string[] = [], chart?: Chart): Block[] {
  const layout = page % 2 ? COLUMN.odd : COLUMN.even;
  const words = all.filter((w) => !figures.some((f) => inside(w, f.box)) && !(chart && inside(w, chart.box)));
  let placed = !chart;
  const place = () => { blocks.push({ type: 'table', ...chartTable(all, chart!), page }); placed = true; open = undefined; previous = undefined; };
  const chartColumn = chart && (chart.box[0] < layout.split ? 0 : 1);
  const blocks: Block[] = [];
  /** What a following indented or wrapped line belongs to. */
  let open: { append(text: string, wrapped: boolean): void } | undefined;
  let previous: Line | undefined;
  let listColumn: number | undefined;

  const picture = (f: Figure) => {
    blocks.push({ type: 'figure', src: `figures/${f.name}.png`, alt: f.alt!, ...(f.caption ? { caption: f.caption } : {}), page, transcribed: true } as Block);
    open = undefined;
  };
  const columnOf = (f: Figure) => (f.box[2] <= layout.split + 20 ? 0 : f.box[0] >= layout.split - 20 ? 1 : undefined);

  for (const col of [0, 1] as const) {
    const waiting = figures.filter((f) => f.name && columnOf(f) === col);
    const lines = linesOf(words.filter((w) => (col === 0 ? w.x0 < layout.split : w.x0 >= layout.split)))
      .filter((l) => !/^ALIGNMENT-\d+$|Technical Supplement$/.test(l.text) && !(l.h > 16 && l.text === 'Alignment') && !captions.some((c) => slugify(c).replace(/-/g, '').includes(slugify(l.text).replace(/-/g, ''))));
    const margin = layout.margins[col]!;
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i]!;
      if (!placed && col === chartColumn && l.y > chart!.box[3]) place();
      // Only before a step or heading: a figure beside a step must not split its sentence.
      const starts = BULLET.test(l.words[0]!.text) || (Math.abs(l.tall - 10.9) < 0.05 && Math.abs(l.x - margin) < 3);
      while (waiting.length && starts && l.y - l.h >= waiting[0]!.box[3]) picture(waiting.shift()!);
      // The line above filled the column (or ran up to a figure beside it), so this one carries on from it.
      const edge = previous ? layout.right[previous.x >= layout.split ? 1 : 0]! : 0;
      const beside = previous && figures.find((f) => f.box[1] < previous!.y && f.box[3] > previous!.y - previous!.h && f.box[0] > previous!.x && f.box[0] < edge);
      const wrapped = !!previous && (previous.text.endsWith('-') || previous.end >= (beside ? beside.box[0] - 14 : edge - 6));

      if (l.h < 7.2) {
        const table: Line[] = [l];
        while (i + 1 < lines.length && lines[i + 1]!.h < 7.2 && lines[i + 1]!.y - table.at(-1)!.y < 14) table.push(lines[++i]!);
        blocks.push({ type: 'table', ...tableFrom(table.flatMap((t) => t.words)), page });
        open = undefined; previous = undefined;
        continue;
      }
      if (l.h > 13.9 && l.h < 14.2 && !BULLET.test(l.words[0]!.text)) {
        blocks.push({ type: 'heading', level: 2, id: slugify(l.text), text: l.text, page });
        open = undefined;
      } else if (Math.abs(l.tall - 10.9) < 0.05 && Math.abs(l.x - margin) < 3 && !BULLET.test(l.words[0]!.text)) {
        blocks.push({ type: 'heading', level: 3, id: slugify(l.text), text: l.text, page });
        open = undefined;
      } else if (Math.abs(l.tall - 11.96) < 0.05 && Math.abs(l.x - margin) < 3) {
        // Italic sub-heading within a procedure ("OCXO Only").
        blocks.push({ type: 'heading', level: 4, id: slugify(l.text), text: l.text, page });
        open = undefined;
      } else if (BULLET.test(l.words[0]!.text)) {
        let list = blocks.at(-1);
        // A list starts again in the second column: the text layer need not run straight on from the first.
        if (list?.type !== 'list' || listColumn !== col) blocks.push((list = { type: 'list', ordered: false, items: [], page }));
        const items = list.items;
        items.push(l.text);
        listColumn = col;
        open = { append: (t, w) => { items[items.length - 1] = w ? wrap(items.at(-1)!, t) : `${items.at(-1)}\n${t}`; } };
      } else if (/^Note:/.test(l.text)) {
        const note: Block = { type: 'note', tone: 'note', label: 'Note', text: l.text.replace(/^Note:\s*/, ''), page };
        blocks.push(note);
        open = { append: (t, w) => { note.text = w ? wrap(note.text!, t) : `${note.text}\n${t}`; } };
      } else if (open && (l.x > margin + 8 || (blocks.at(-1)?.type === 'p' && previous && l.y - previous.y < 17))) {
        // Within a step or note, or the next line of a paragraph.
        open.append(l.text, wrapped || blocks.at(-1)?.type === 'p');
      } else {
        const p: Block = { type: 'p', text: l.text, page };
        blocks.push(p);
        open = { append: (t, w) => { p.text = w ? wrap(p.text, t) : `${p.text}\n${t}`; } };
      }
      previous = l;
    }
    if (!placed && col === chartColumn) place();
    waiting.forEach(picture);
  }
  figures.filter((f) => f.name && columnOf(f) === undefined).forEach(picture);
  return blocks;
}

const panel = (page: number, box: Box, shows: string): Figure => ({ box, name: `alignment-p${page}-panel`, alt: `Front panel, showing the [1(1.8)], [2(3.5)] and [3(7)] keys, the (VFO-A) and (VFO-B) [SELECT] knobs, and the sub displays reading ${shows}.` });
const board = (page: number, box: Box, caption: string, points: string): Figure => ({ box, name: `alignment-p${page}-points`, alt: `Board drawing marking the alignment points ${points}.`, caption });
const mic = (page: number, box: Box): Figure => ({ box, name: `alignment-p${page}-mic`, alt: 'MIC jack pinout, marking the MIC IN and MIC GND pins.' });

/** Figure boxes in points, read from the page renders. */
const FIGURES: Record<number, Figure[]> = {
  18: [panel(18, [48, 232, 254, 414], '01-01, MTR FULL, 141'), board(18, [30, 422, 548, 761], 'PA-A Unit Points', 'pin 1 of J5520 and TP5518')],
  19: [panel(19, [76, 344, 294, 526], '01-04, TEMP, 70')],
  21: [board(21, [70, 66, 570, 434], 'LOCAL Unit Alignment Points', 'TP4012, TP4013, T4003, T4004, T4006, T4002, J4001, J4002, TP4014, TP4004, TP4010, TP4003 and TP4001')],
  23: [board(23, [124, 400, 540, 722], 'RX-1 Unit (Receiver Section) Alignment Points', 'T3026, T3027, T3020, TP3023, T3018, T3021, T3025, TP3038, T3031, T3032 and TP3020')],
  29: [board(29, [74, 352, 572, 730], 'TRX Unit Alignment Points', 'T1019, T1026, T1040, T1022, T1029, T1034, T1035, T1011, T1028, T1023, J1033, T1012, TP1043, T1027, T1038, T1030, T1010, T1017, T1007, J1043, T1024, T1004 and J1002')],
  33: [board(33, [74, 384, 572, 730], 'TRX Unit Alignment Points', 'TP1043, T1011, T1017, T1007, J1043, T1024 and J1002')],
  35: [board(35, [44, 152, 592, 740], 'PA-B Unit (200 W Type) Alignment Points', 'J5520, TP5520, TP5519, J5517, J5530, TP5518, TP5517, J5501 and J5531, on the solder side')],
  36: [mic(36, [205, 254, 286, 314])],
  37: [mic(37, [510, 396, 592, 454])],
  39: [board(39, [330, 226, 574, 490], 'TUNER Unit Alignment Points', 'TC6001 and pin 3 of J6002')],
  41: [mic(41, [236, 124, 314, 184])],
  42: [board(42, [300, 206, 576, 540], 'TRX Unit Alignment Points', 'J1020')],
  43: [board(43, [148, 422, 494, 726], 'SCP Unit Alignment Points', 'TP2703, TP2702, VR2701, TP2701, T2704 and T2707')],
};

const BANDS = ['1.9 MHz', '3.5 MHz', '7 MHz', '10 MHz', '14 MHz', '18 MHz', '21 MHz', '24 MHz', '28 MHz', '50 MHz'];
const CHARTS: Record<number, Chart> = {
  // The power, PO meter and ALC meter calibration chart: a band printed sideways beside each five rows.
  39: {
    box: [52, 296, 302, 764], columns: [65, 103, 142, 181, 242, 270], key: /^maximum$/, group: { size: 5, labels: BANDS },
    header: ['', 'Alignment Menu', '', '', 'Wattmeter', 'PO meter', 'ALC-meter'],
  },
  // SWR meter: the frequency spans four rows, and VF and VR stand under J1020.
  42: { box: [300, 60, 575, 196], columns: [305, 362, 440, 485, 520], key: /^30-\d\d$/, header: ['Frequency', 'Alignment Menu', 'SWR', 'J1020 VF', 'J1020 VR'] },
};

/** `verify` findings checked against the page: the PDF stores this row's cells out of order; the table is as printed. */
const ACCEPTED: Record<string, string[]> = {
  'alignment-transmitter-mode': ['row “27-04 CAL10”: ours has [10 100 mhz cwu 75 w w ± 5], PDF has []'],
};

/** Who the notes below are from. */
const SITE: Attribution = { author: { name: 'FTDX5000MP Information Repository' }, url: '/about', title: 'Site note' };

export interface SiteNote { after: string; text: string }

/** Places where the manual appears to be wrong. Its text stays as printed; each note follows the step or table. */
const NOTES: Record<string, SiteNote[]> = {
  'alignment-main-receiver': [{ after: '05-04 M-RF6k', text: 'The table prints “05-04 M-RF6k” between 06-03 and 06-05, so 06-04 appears to be meant. 05-04 is also the number of M-S7 in the S-meter table above.' }],
  'alignment-sub-receiver': [{ after: '12-01 M-RF3k', text: 'The table prints these sub receiver parameters with “M-”, as for the main receiver; the other sub receiver parameters begin “S-”. Check the name the radio shows.' }],
  'alignment-transmitter-mode': [
    { after: '+0 mV', text: '“+0 mV” is as printed and appears to be a misprint. The intended level is not clear from the page; do not rely on this figure.' },
    { after: '27-01 CLA1.8', text: 'The step prints “27-01 CLA1.8”; the table for this procedure prints “27-01 CAL1.8”.' },
    { after: 'd40 rAC', text: '“d40 rAC” through “d49 rAC” do not match this chapter’s numbering. The table for this procedure lists 28-01 RAC1.8 to 28-10 RAC50.' },
  ],
};

export function addNotes(blocks: Block[], notes: SiteNote[]): Block[] {
  return notes.reduce((out, n) => {
    const has = (s: string) => s.replace(/\n/g, ' ').includes(n.after);
    const i = out.findIndex((b) => (b.type === 'list' && b.items.some(has)) || (b.type === 'table' && b.rows.some((r) => r.some(has))));
    const b = out[i];
    if (!b) throw new Error(`no step or table contains “${n.after}”`);
    const note: Block = { type: 'note', tone: 'caution', label: 'Site note', text: n.text, by: SITE, page: b.page! };
    const cut = b.type === 'list' ? b.items.findIndex(has) + 1 : 0;
    // A list is split after the step; the rest carries on below the note.
    const parts: Block[] = b.type === 'list' ? [{ ...b, items: b.items.slice(0, cut) }, note, ...(cut < b.items.length ? [{ ...b, items: b.items.slice(cut) }] : [])] : [b, note];
    return [...out.slice(0, i), ...parts, ...out.slice(i + 1)];
  }, blocks);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pdf = openPdf({ pdf: 'yaesu_ftdx5000_sm.pdf', printedOffset: 0 });
  const dir = contentDir('technical-supplement');
  for (const s of TS_SECTIONS.filter((x) => x.slug.startsWith('alignment-'))) {
    const file = join(dir, `${s.slug}.json`);
    if (existsSync(file) && (JSON.parse(readFileSync(file, 'utf8')) as { reviewed: boolean }).reviewed) {
      console.log(`${s.slug}: reviewed, left alone`);
      continue;
    }
    const pages = printedPages(s);
    const figures = pages.flatMap((p) => (FIGURES[p] ?? []).map((f) => [p, f] as const));
    const blocks = addNotes(pages.flatMap((p) => convertPage(pdf.pageWords(p), p, FIGURES[p], (FIGURES[p] ?? []).flatMap((f) => f.caption ?? []), CHARTS[p])), NOTES[s.slug] ?? []);
    const ids = new Map<string, number>();
    for (const b of blocks) {
      if (b.type !== 'heading') continue;
      const n = (ids.get(b.id) ?? 0) + 1;
      ids.set(b.id, n);
      if (n > 1) b.id = `${b.id}-${n}`;
    }
    writeFileSync(file, `${JSON.stringify({
      id: `technical-supplement/${s.slug}`, source: 'manual', authority: 'official', collection: 'technical-supplement',
      attribution: {
        author: { name: 'Vertex Standard Co., Ltd.', url: 'https://www.yaesu.com' },
        url: `/library/technical-supplement/${s.slug}`,
        title: `FTDX5000 Technical Supplement — ${s.title}`,
        container: { title: 'FTDX5000 Series Technical Supplement (EH036H90C)', url: '/library/technical-supplement' },
      },
      path: s.path, pages, reviewed: false,
      ...(ACCEPTED[s.slug] ? { accepted: ACCEPTED[s.slug] } : {}),
      figures: Object.fromEntries(figures.filter(([, f]) => f.name).map(([page, f]) => [`figures/${f.name}.png`, { page, box: f.box }])),
      blocks,
    }, null, 2)}\n`);
    console.log(`${s.slug}: ${blocks.length} blocks`);
  }
}
