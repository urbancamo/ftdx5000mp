import type { Attribution, Block, Document } from '@ftdx5000/corpus';

/** One row of a parts list, its cells as printed. Empty cells are left out. */
export interface Part {
  /** Reference designator, without the printed space: "C1009". */
  ref: string;
  description: string;
  value?: string;
  /** The V/W column. */
  rating?: string;
  tolerance?: string;
  /** The maker's designation. */
  maker?: string;
  /** Vertex Standard part number. */
  partNumber?: string;
  version?: string;
  /** Production lots the row applies to: "1-", "8-10". */
  lot?: string;
  /** Board side and grid square on that board's parts layout. */
  side?: 'A' | 'B';
  grid?: string;
  /** PDF page of the parts list. */
  page: number;
}

/** The parts list of one board unit, `content/<publication>/parts/<slug>.json`. */
export interface PartsList {
  id: string;
  collection: string;
  attribution: Attribution;
  /** The board unit as printed, without "Unit": "TRX", "VRF-A". */
  unit: string;
  pages: number[];
  parts: Part[];
}

export type Side = 'A' | 'B';

/** The grid a parts list's squares refer to, in fractions of the drawing's image. */
export interface Grid {
  cols: number; rows: number;
  /** Column A starts at `x`, row 1 at `y`; a negative `w` or `h` runs leftwards or upwards. */
  x: number; w: number; y: number; h: number;
  /** The drawn grid's right edge, which cuts off the last column. */
  right: number;
  /** Worked out from where the parts are, because the list's squares are not the ones printed on the drawing. */
  inferred?: boolean;
}

/** One parts-layout drawing. */
export interface Layout {
  /** Parts list slug: "trx". */
  unit: string;
  /** PDF page. */
  page: number;
  sides: Side[];
  /** Production lots it applies to, [first, last]; null for "onwards". */
  lots: [number, number | null];
  /** Relative to the publication's content folder. */
  image: string;
  /** Only where the parts list's squares can be placed on the drawing; `sides[0]` is the gridded side. */
  grid?: Grid;
}

/** The part's grid square on a drawing, as fractions of the image; undefined when it cannot be placed. */
export function squareOf(layout: Layout, part: Pick<Part, 'side' | 'grid'>): { left: number; top: number; width: number; height: number } | undefined {
  const g = layout.grid;
  const m = /^([a-zA-Z])(\d{1,2})$/.exec(part.grid ?? '');
  if (!g || !m || part.side !== layout.sides[0]) return undefined;
  const col = m[1]!.toUpperCase().charCodeAt(0) - 65, row = Number(m[2]) - 1;
  if (col >= g.cols || row < 0 || row >= g.rows) return undefined;
  const x = g.x + col * g.w, y = g.y + row * g.h;
  const left = Math.min(x, x + g.w), width = Math.abs(g.w);
  return { left, top: Math.min(y, y + g.h), width: Math.min(width, g.right - left), height: Math.abs(g.h) };
}

/** Whether a row's printed lots ("1-", "8-10", "4") include any of a drawing's. */
export function lotsOverlap(lot: string | undefined, [from, to]: [number, number | null]): boolean {
  const m = /^(\d+)(-(\d*))?$/.exec(lot ?? '');
  if (!m) return true;
  const first = Number(m[1]), last = m[2] === undefined ? first : m[3] ? Number(m[3]) : Infinity;
  return first <= (to ?? Infinity) && last >= from;
}

export const normaliseRef = (typed: string): string => typed.toUpperCase().replace(/[\s-]+/g, '');

/** The kind of part, for search: from the printed description, else the reference's letters. */
export function partType(ref: string, description: string): string {
  const byDescription: [RegExp, string][] = [
    [/^IC\b/, 'integrated circuit'], [/FET/, 'field-effect transistor'], [/TRANSISTOR/, 'transistor'], [/\bLED\b/, 'LED'],
    [/SURGE/, 'surge absorber'], [/DIODE/, 'diode'], [/CAP/, 'capacitor'], [/RES\b|RES\./, 'resistor'], [/RELAY/, 'relay'],
    [/TRANS/, 'transformer'], [/COIL|RFC/, 'coil'], [/FERRITE/, 'ferrite bead'], [/FILTER/, 'filter'], [/XTAL|TCXO|VCXO/, 'crystal or oscillator'],
    [/SWITCH/, 'switch'], [/CONNECTOR|SOCKET/, 'connector'], [/WIRE/, 'wire'], [/TERMINAL/, 'terminal'], [/POT\./, 'potentiometer'],
  ];
  const found = byDescription.find(([re]) => re.test(description));
  if (found) return found[1];
  const prefix = ref.replace(/\d+$/, '');
  return ({ C: 'capacitor', R: 'resistor', Q: 'semiconductor', D: 'diode', L: 'coil', T: 'transformer', J: 'connector', S: 'switch' } as Record<string, string>)[prefix] ?? 'part';
}

/** One row as a line of text, as search and Ask see it. */
export function partLine(p: Part): string {
  const fields = [
    partType(p.ref, p.description), p.description, p.value, p.rating, p.tolerance, p.maker,
    p.partNumber && `part number ${p.partNumber}`, p.version, p.lot && `lots ${p.lot}`,
    p.side && `side ${p.side}${p.grid ? ` square ${p.grid}` : ''}`,
  ];
  return `${p.ref}: ${fields.filter(Boolean).join(', ')}`;
}

/** Rows per block: small enough that a chunk (cut at headings) stays quotable. */
const ROWS = 12;

/** A parts list as a corpus Document, so search and Ask treat it like any other source. */
export function partsDocument(list: PartsList): Document & { pages: number[] } {
  const blocks: Block[] = [];
  const ids = new Set<string>();
  // A block never spans two printed pages, so a citation names the page the row is on.
  const groups: Part[][] = [];
  for (const part of list.parts) {
    const group = groups.at(-1);
    if (group && group.length < ROWS && group[0]!.page === part.page) group.push(part);
    else groups.push([part]);
  }
  for (const rows of groups) {
    const first = rows[0]!, last = rows.at(-1)!;
    let id = first.ref.toLowerCase();
    while (ids.has(id)) id += '-more';
    ids.add(id);
    blocks.push({ type: 'heading', level: 2, id, text: `${list.unit} Unit parts ${first.ref} to ${last.ref}`, page: first.page });
    blocks.push({ type: 'list', ordered: false, items: rows.map(partLine), page: first.page });
  }
  return { id: list.id, source: 'manual', authority: 'official', collection: list.collection, attribution: list.attribution, path: ['Parts Lists'], pages: list.pages, blocks };
}

export const unitOf = (list: PartsList): string => list.id.slice(list.id.indexOf('/parts-') + '/parts-'.length);

/** The board's name in its own manual's section slugs: the amplifier's units are prefixed to keep addresses apart. */
export const boardSlug = (unit: string): string => unit.replace(/^(vl-1000|dmu-2000)-/, '');

const RADIOS: Record<string, string> = { 'vl-1000-supplement': 'VL-1000 ', 'dmu-2000-supplement': 'DMU-2000 ' };
/** What tells another unit's board from the transceiver's of the same name: "VL-1000 " or nothing. */
export const radioOf = (list: PartsList): string => RADIOS[list.collection] ?? '';

export interface FoundPart { unit: string; ref: string; row: Part }

const REF = /^[A-Z]{1,3}\d{1,4}$/;
const PART_NUMBER = /^[A-Z]{1,2}\d{6,8}[A-Z]?$/;

/**
 * Parts matching what someone typed: a reference ("q 1010"), the start of one ("Q101") or a Yaesu part number.
 * One result per board and reference; anything else (ordinary words) finds nothing.
 */
export function findParts(lists: PartsList[], typed: string, limit = 50): FoundPart[] {
  const q = normaliseRef(typed);
  const byNumber = PART_NUMBER.test(q);
  if (!byNumber && !(REF.test(q) && /\d{2}/.test(q))) return [];
  const exact: FoundPart[] = [], starting: FoundPart[] = [];
  const seen = new Set<string>();
  for (const list of lists) {
    const unit = unitOf(list);
    for (const row of list.parts) {
      const into = byNumber ? (row.partNumber === q ? exact : null) : row.ref === q ? exact : row.ref.startsWith(q) ? starting : null;
      if (!into || seen.has(`${unit}/${row.ref}`)) continue;
      seen.add(`${unit}/${row.ref}`);
      into.push({ unit, ref: row.ref, row });
    }
  }
  return (exact.length ? exact : starting).slice(0, limit);
}

/** The drawings that show a row's part: its board, side and lots; the latest production first. */
export function drawingsFor(layouts: Layout[], unit: string, row: Pick<Part, 'side' | 'lot'>): Layout[] {
  return layouts
    .filter((l) => l.unit === unit && (!row.side || l.sides.includes(row.side)) && lotsOverlap(row.lot, l.lots))
    .sort((a, b) => b.lots[0] - a.lots[0] || a.page - b.page);
}
