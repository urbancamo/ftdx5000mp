// Read the CAT reference's "Control Command Tables" (printed pp. 4–18) from the PDF's word positions, so ~100 command
// layouts are transcribed by machine rather than retyped. For each command:
//  - a heading: the command code and function as printed ("AC ANTENNA TUNER CONTROL", id `ac`);
//  - a table that transcribes the byte grid line for line: each row of position numbers ("Set 1 2 … 10") and, under it,
//    the characters printed in those positions, each placed in the column of the nearest position number;
//  - the parameter notes printed beside the grid, one paragraph per parameter ("P1 0: Fixed"), continuation lines
//    kept as line breaks; free text (not starting with a parameter) as its own paragraph.
// Usage: node src/cat-tables.ts <printed page> → JSON blocks on stdout.
import type { Block } from '@ftdx5000/corpus';
import type { Word } from './pdf.ts';
import { select } from './publications.ts';

// Positions are relative to the page's left margin (where "Set" starts: x ≈ 75 on even pages, 47 on odd ones); the
// grid's right edge is measured per command.
const LABELS = new Set(['Set', 'Read', 'Answer']);

interface Line { y: number; words: Word[] }

/** Group words into printed lines (baselines within 2.5 pt), each sorted left to right. */
export function lines(words: Word[]): Line[] {
  const out: Line[] = [];
  for (const w of [...words].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)) {
    const l = out.find((l) => Math.abs(l.y - w.y0) <= 2.5);
    if (l) l.words.push(w);
    else out.push({ y: w.y0, words: [w] });
  }
  for (const l of out) l.words.sort((a, b) => a.x0 - b.x0);
  return out.sort((a, b) => a.y - b.y);
}

/** Words that touch ("A" + "C" in a heading set with kerning) joined into one. */
function joinTouching(ws: Word[]): Word[] {
  const out: Word[] = [];
  for (const w of ws) {
    const last = out.at(-1);
    if (last && w.x0 - last.x1 < 0.8 && Math.abs(w.y0 - last.y0) < 4) out[out.length - 1] = { ...last, text: last.text + w.text, x1: w.x1 };
    else out.push({ ...w });
  }
  return out;
}

const sh = (label: string, ...cells: string[]) => [label, ...cells, ...new Array(6 - cells.length).fill('')];
/**
 * Notes whose printed layout the parser cannot follow (side-by-side lists, wrapped option grids), read from the page
 * by eye. Their words are still checked against the text layer by `verify`.
 */
const HAND_NOTES: Record<string, Block[]> = {
  DP: [
    { type: 'p', text: 'P1 0: World Clock Display\n1: Band Scope Display\n2: AF Oscilloscope/Spectrum Analyzer Display\n3: Log Book Display\n4: Temperature/SWR Display\n5: Rotator Display\n6: Memory Channel List Display' },
    { type: 'p', text: '※: This command does not activates when the optional Data Managemnt Unit is not attached.' },
  ],
  FR: [
    { type: 'p', text: 'P1 0: Main (VFO-A) Band Receiver: RX, Sub (VFO-B) Band Receiver: “OFF”\n1: Main (VFO-A) Band Receiver: Mute, Sub (VFO-B) Band Receiver: “OFF”\n2: Main (VFO-A) Band Receiver: RX, Sub (VFO-B) Band Receiver: RX\n3: Main (VFO-A) Band Receiver: Mute, Sub (VFO-B) Band Receiver: RX' },
  ],
  TX: [
    { type: 'p', text: 'P1 0: RADIO TX “OFF” CAT TX “OFF”\n1: RADIO TX “OFF” CAT TX “ON”\n2: RADIO TX “ON” CAT TX “OFF” (Answer)' },
  ],
  LM: [
    { type: 'p', text: 'P1 0: DVS\n1: P. B' },
    { type: 'p', text: 'P2 When P1=0\n0: DVS (Recording Stop)\n1: DVS (CH “1” Recording Start/Stop)\n2: DVS (CH “2” Recording Start/Stop)\n3: DVS (CH “3” Recording Start/Stop)\n4: DVS (CH “4” Recording Start/Stop)\n5: DVS (CH “5” Recording Start/Stop)\nWhen P1=1\n0: P.B (Recording Stop)\n1: P.B (Recording Start)' },
  ],
  PB: [
    { type: 'p', text: 'P1 0: DVS\n1: P.B' },
    { type: 'p', text: 'P2 When P1=0\n0: DVS (Recording Stop)\n1: DVS (CH “1” Playback Start)\n2: DVS (CH “2” Playback Start)\n3: DVS (CH “3” Playback Start)\n4: DVS (CH “4” Playback Start)\n5: DVS (CH “5” Playback Start)\nWhen P1=1\n0: P.B (Playback Stop)\n1: P.B (Playback Start)' },
  ],
  RF: [
    { type: 'p', text: 'P1\n0: Main (VFO-A) Band Receiver\n1: Sub (VFO-B) Band Receiver' },
    { type: 'p', text: 'P2 0: AUTO\n1: 15 kHz\n2: 6 kHz\n3: 3 kHz\n4: 600 Hz (Main)\n5: 300 Hz (Main)' },
    { type: 'p', text: 'P3 1: 15 kHz\n2: 6 kHz\n3: 3 kHz\n4: AUTO - 15 kHz\n5: AUTO - 6kHz\n6: AUTO - 3 kHz\n7: 600 Hz (Main)\n8: 300 Hz (Main)\n9: AUTO - 600 Hz (Main)\nA: AUTO - 300 Hz (Main)' },
  ],
  SH: [
    { type: 'p', text: 'P1 0: Main (VFO-A) Band Receiver\n1: Sub (VFO-B) Band Receiver' },
    { type: 'p', text: 'P2 00 [Default]' },
    { type: 'table', header: [], rows: [
      sh('SSB NARROW', '01: 200', '02: 400', '03: 600', '04: 850', '05: 1100'),
      sh('', '06: 1350', '07: [1500]'),
      sh('SSB WIDE', '07: 1500', '08: 1650', '09: 1800', '10: 1950', '11: 2100'),
      sh('', '12: 2250', '13: [2400]', '14: - - - -', '15: 2500', '16: 2600'),
      sh('', '17: 2700', '18: 2800', '19: 2900', '20: 3000', '21: 3200'),
      sh('', '22: 3400', '23: 3600', '24: 3800', '25: 4000'),
      sh('CW NARROW', '01: 50', '02: 100', '03: 150', '04: 200', '05: 250'),
      sh('', '', '06: 300', '07: 350', '08: 400', '09: 450', '10: [500]'),
      sh('CW WIDE', '10: 500', '11: 800', '12: 1200', '13: 1400', '14: 1700'),
      sh('', '15: 2000', '16: [2400]'),
      sh('RTTY NARROW', '01: 50', '02: 100', '03: 150', '04: 200', '05: 250'),
      sh('', '', '06: [300]', '07: 350', '08: 400', '09: 450', '10: 500'),
      sh('RTTY WIDE', '10: [500]', '11: 800', '12: 1200', '13: 1400', '14: 1700'),
      sh('', '15: 2000', '16: 2400'),
      sh('PSK NARROW', '01: 50', '02: 100', '03: 150', '04: 200', '05: 250'),
      sh('', '06: [300]', '07: 350', '08: 400', '09: 450', '10: 500'),
      sh('PSK WIDE', '10: [500]', '11: 800', '12: 1200', '13: 1400', '14: 1700'),
      sh('', '15: 2000', '16: 2400'),
    ] },
  ],
};

/** Split a line into runs separated by gaps wider than `gap` points. */
function segments(ws: Word[], gap = 8): Word[][] {
  const out: Word[][] = [];
  for (const w of ws) {
    const cur = out.at(-1);
    if (cur && w.x0 - cur.at(-1)!.x1 <= gap) cur.push(w);
    else out.push([w]);
  }
  return out;
}

const text = (ws: Word[]) => ws.map((w) => w.text).join(' ');
const isPosition = (t: string) => /^(\d{1,2}|~|nn|\*\*)$/.test(t);
const centre = (w: Word) => (w.x0 + w.x1) / 2;

export function parseCommandPage(words: Word[], page: number): Block[] {
  // Body only: below the page titles, above the footer.
  // Commands stop at a chart or table printed below them ("CTCSS TONE CHART", "TABLE 1").
  const titles = lines(words).filter((l) => /CTCSSTONECHART|^TABLE\d$/.test(l.words.map((w) => w.text).join('')));
  const end = Math.min(800, ...titles.map((l) => l.y - 2));
  const body = words.filter((w) => w.y0 > 75 && w.y0 < end);
  const all = lines(body);
  const margin = Math.min(...body.filter((w) => LABELS.has(w.text)).map((w) => w.x0));
  if (!Number.isFinite(margin)) return [];

  const MARGIN_X = margin + 5;
  // Headings: the code at the margin and the function name level with it, left of the notes.
  const left = lines(body.filter((w) => w.x0 < margin + 225));

  // Commands start with a two-character code at the left margin, its function name level with it.
  const starts: { y: number; code: string; name: string }[] = [];
  for (const l of left) {
    const ws = joinTouching(l.words);
    const first = ws[0]!;
    if (first.x0 > MARGIN_X || !/^[A-Z][A-Z0-9]$/.test(first.text) || LABELS.has(first.text)) continue;
    const name = left.filter((m) => Math.abs(m.y - l.y) <= 6).flatMap((m) => m.words).filter((w) => w.x0 >= margin + 30 && w.x0 < margin + 185).sort((a, b) => a.x0 - b.x0);
    if (name.length === 0 || !/[A-Z]{2}/.test(text(name))) continue;
    if (starts.some((s) => Math.abs(s.y - l.y) <= 6)) continue;
    starts.push({ y: l.y, code: first.text, name: text(name) });
  }

  const blocks: Block[] = [];
  starts.forEach((cmd, i) => {
    const top = cmd.y - 4, bottom = starts[i + 1] ? starts[i + 1]!.y - 4 : 800;
    blocks.push({ type: 'heading', level: 3, text: `**${cmd.code}** ${cmd.name}`, id: cmd.code.toLowerCase(), page });

    const region = all.filter((l) => l.y >= top && l.y < bottom);
    // Position rows: an optional label, then a run of position numbers. The grid ends where the widest run ends.
    const positionRun = (ws: Word[]) => {
      const label = LABELS.has(ws[0]!.text) && ws[0]!.x0 < MARGIN_X ? ws[0]! : undefined;
      const run: Word[] = [];
      for (const w of label ? ws.slice(1) : ws) {
        if (w.x0 >= margin + 225 || !isPosition(w.text) || (run.length && w.x0 - run.at(-1)!.x1 > 14)) break;
        run.push(w);
      }
      return run.length >= 3 ? { label, run } : label ? { label, run: [] } : undefined;
    };
    const gridRight = Math.max(...region.flatMap((l) => positionRun(l.words)?.run.map((w) => w.x1) ?? [0])) + 3;
    const gridLines = region.map((l) => ({ y: l.y, words: l.words.filter((w) => w.x0 < gridRight) })).filter((l) => l.words.length && l.y > cmd.y + 6);
    const right = region.flatMap((l) => l.words.filter((w) => w.x0 >= gridRight && !(Math.abs(l.y - cmd.y) <= 6)));

    // The grid: position rows, each followed by the characters printed under it (one row, even when the characters
    // sit at slightly different heights). A "**" printed just beside or below the last position belongs to the row.
    const rows: string[][] = [];
    let centres: number[] = [];
    let pending: Word[] = [];
    const flush = () => {
      if (!pending.length) return;
      if (!centres.length) throw new Error(`p.${page} ${cmd.code}: characters before any position row: ${text(pending)}`);
      const cells: string[] = new Array(centres.length).fill('');
      for (const w of pending.sort((a, b) => a.x0 - b.x0)) {
        let best = 0;
        centres.forEach((c, k) => { if (Math.abs(c - centre(w)) < Math.abs(centres[best]! - centre(w))) best = k; });
        cells[best] = cells[best] ? `${cells[best]} ${w.text}` : w.text;
      }
      rows.push(['', ...cells]);
      pending = [];
    };
    for (const l of gridLines) {
      const ws = l.words;
      const pos = positionRun(ws);
      if (pos && pos.run.length) {
        flush();
        centres = pos.run.map(centre);
        rows.push([pos.label?.text ?? '', ...pos.run.map((w) => w.text)]);
        continue;
      }
      if (pos?.label) { flush(); centres = []; rows.push([pos.label.text]); continue; }
      const stars = ws.filter((w) => w.text === '**');
      const lastRow = rows.at(-1);
      if (stars.length && lastRow && !lastRow.includes('**') && lastRow[0] !== '' && centres.length) {
        lastRow.push('**');
        centres.push(centre(stars[0]!));
      }
      pending.push(...ws.filter((w) => !stars.includes(w) || !rows.at(-1)?.includes('**')));
    }
    flush();
    const width = Math.max(...rows.map((r) => r.length));
    blocks.push({ type: 'table', header: [], rows: rows.map((r) => [...r, ...new Array(width - r.length).fill('')]), page });

    // Parameter notes beside the grid. Each note keeps its pieces with their positions, so a note printed in
    // sub-columns can be read down the columns when its values run that way (00, 01, 02 … then 06, 07 …).
    type Part = { x: number; y: number; text: string };
    const items: { textX: number; lastY: number; key: number; label: string; parts: Part[] }[] = [];
    for (const l of lines(right)) {
      for (const seg of segments(l.words)) {
        const m = /^(P\d+)(:?)$/.exec(seg[0]!.text);
        if (m) {
          const after = seg.slice(1);
          const textX = after[0]?.x0 ?? seg[0]!.x1;
          items.push({ textX, lastY: l.y, key: Number(m[1]!.slice(1)), label: seg[0]!.text, parts: after.length ? [{ x: textX, y: l.y, text: text(after) }] : [] });
          continue;
        }
        // A continuation belongs to the parameter whose text column it lines up with; failing that, to the most recent
        // parameter to its left. Text at the label column that is not a parameter is free text. A lone ":" is the
        // reference mark "※:" (the mark itself is missing from the word boxes).
        const x = seg[0]!.x0;
        const t = text(seg).replace(/^: /, '※: ');
        const left = items.filter((it) => it.textX <= x + 3);
        const recent = [...left].sort((a, b) => b.lastY - a.lastY);
        const owner = recent.find((it) => Math.abs(it.textX - x) <= 4) ?? recent[0];
        if (owner) { owner.parts.push({ x, y: l.y, text: t }); owner.lastY = l.y; }
        else items.push({ textX: x, lastY: l.y, key: (items.at(-1)?.key ?? 0) + 0.5, label: '', parts: [{ x, y: l.y, text: t }] });
      }
    }
    const notes: Block[] = [];
    for (const it of [...items].sort((a, b) => a.key - b.key)) {
      const cols: Part[][] = [];
      for (const p of [...it.parts].sort((a, b) => a.x - b.x)) {
        const c = cols.find((c) => Math.abs(c[0]!.x - p.x) <= 6);
        if (c) c.push(p); else cols.push([p]);
      }
      cols.forEach((c) => c.sort((a, b) => a.y - b.y));
      const lead = (p?: Part) => { const m = /^([0-9A-F]{1,2}):/.exec(p?.text ?? ''); return m ? parseInt(m[1]!, 16) : NaN; };
      const downColumns = cols.length > 1 && cols.every((c) => c.length > 1) && lead(cols[0]![1]) - lead(cols[0]![0]) === 1;
      const ordered = downColumns ? cols.flat() : [...it.parts].sort((a, b) => a.y - b.y || a.x - b.x);
      const body = ordered.map((p) => p.text).join('\n').replace(/([a-z])-\n([a-z])/g, '$1$2');
      notes.push({ type: 'p', text: it.label ? `${it.label}${body ? ` ${body}` : ''}` : body, page });
    }
    blocks.push(...(HAND_NOTES[cmd.code]?.map((b) => ({ ...b, page })) ?? notes));
  });
  return blocks;
}

/**
 * The EX command's menu tables (TABLE 1–3: P1 | FUNCTION | P2 | BYTE), from the layout text. Columns are cut at the
 * header's positions; a line without a menu number continues the P2 cell above (a wrapped list, so joined with a space).
 * Stops at the byte-layout drawings ("Menu Item …") that follow Table 3.
 */
export function parseExTables(layout: string, page: number): Block[] {
  const out: Block[] = [];
  const all = layout.split('\n');
  for (let i = 0; i < all.length; i++) {
    const t = /^\s*TABLE (\d)\s*$/.exec(all[i]!);
    if (!t) continue;
    const head = all[i + 1]!;
    const cut = ['FUNCTION', 'P2', 'BYTE'].map((c) => head.search(new RegExp(`\\b${c}\\b`)));
    const rows: string[][] = [];
    for (const line of all.slice(i + 2)) {
      if (!line.trim()) continue;
      const col = (k: number) => line.slice(k === 0 ? 0 : cut[k - 1]!, cut[k] ?? undefined).trim();
      const cells = [col(0), col(1), col(2), col(3)];
      if (/^\d{3}$/.test(cells[0]!)) rows.push(cells);
      else if (/^\s*TABLE \d\s*$/.test(line) || /Menu Item|Page \d+|OPERATION REFERENCE/.test(line)) break;
      else {
        const r = rows.at(-1);
        if (!r) throw new Error(`TABLE ${t[1]}: continuation before the first row: ${line}`);
        r[2] = `${r[2]} ${line.trim()}`;
      }
    }
    out.push({ type: 'table', caption: `TABLE ${t[1]}`, header: ['P1', 'FUNCTION', 'P2', 'BYTE'], rows, page });
  }
  return out;
}

/** The CTCSS tone chart: nine printed rows of six number/frequency pairs. */
export function parseToneChart(layout: string, page: number): Block | undefined {
  const all = layout.split('\n');
  const at = all.findIndex((l) => /T\s?ONE\s+C\s?HART/.test(l));
  if (at < 0) return undefined;
  const rows: string[][] = [];
  for (const line of all.slice(at + 1)) {
    if (!line.trim()) { if (rows.length) break; continue; }
    const cells = line.trim().split(/\s{2,}/);
    if (cells.length !== 12) throw new Error(`tone chart: expected 12 cells, got ${cells.length}: ${line}`);
    rows.push(cells);
  }
  return { type: 'table', caption: 'CTCSS TONE CHART', header: [], rows, page };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const printed = Number(process.argv[2]);
  const { pdf } = select(['cat-reference'])[0]!;
  const layout = pdf.pageLayoutText(printed);
  const tone = parseToneChart(layout, printed);
  console.log(JSON.stringify([...parseCommandPage(pdf.pageWords(printed), printed), ...(tone ? [tone] : []), ...parseExTables(layout, printed)], null, 1));
}
