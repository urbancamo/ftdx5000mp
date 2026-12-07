import { describe, expect, it } from 'vitest';
import { chunkDocument } from '@ftdx5000/corpus';
import { drawingsFor, findParts, lotsOverlap, normaliseRef, partsDocument, squareOf, type Layout, type PartsList } from './parts.ts';

const grid = { cols: 10, rows: 6, x: 0.3, w: 0.07, y: 0.15, h: 0.1, right: 0.97 };
const layout: Layout = { unit: 'trx', page: 47, sides: ['A'], lots: [1, 3], image: 'layouts/p047.png', grid };

describe('squareOf', () => {
  it('places a grid reference on the drawing, as fractions of the image', () => {
    const r = squareOf(layout, { side: 'A', grid: 'B3' })!;
    expect([r.left, r.top, r.width, r.height].map((n) => +n.toFixed(3))).toEqual([0.37, 0.35, 0.07, 0.1]);
  });
  it('clips the last column to the edge of the grid', () => {
    expect(squareOf(layout, { side: 'A', grid: 'J1' })!.width).toBeCloseTo(0.04);
  });
  it('gives nothing for another side, a square off the grid, or an ungridded drawing', () => {
    expect(squareOf(layout, { side: 'B', grid: 'b3' })).toBeUndefined();
    expect(squareOf(layout, { side: 'A', grid: 'K1' })).toBeUndefined();
    expect(squareOf(layout, { side: 'A', grid: 'A7' })).toBeUndefined();
    expect(squareOf({ ...layout, grid: undefined }, { side: 'A', grid: 'A1' })).toBeUndefined();
  });
});

describe('squareOf on a list that counts from the opposite corner', () => {
  // LOCAL: negative sizes, so column A is at the right and row 1 at the bottom.
  const turned: Layout = { ...layout, grid: { cols: 9, rows: 6, x: 0.8, w: -0.1, y: 0.9, h: -0.12, right: 0.97, inferred: true } };
  it('runs leftwards and upwards from its origin', () => {
    const r = squareOf(turned, { side: 'A', grid: 'C2' })!;
    expect([r.left, r.top, r.width, r.height].map((n) => +n.toFixed(3))).toEqual([0.5, 0.66, 0.1, 0.12]);
  });
});

describe('lotsOverlap', () => {
  it('matches a printed lot range against a drawing\'s lots', () => {
    expect(lotsOverlap('1-', [8, null])).toBe(true);
    expect(lotsOverlap('1-7', [8, null])).toBe(false);
    expect(lotsOverlap('8-10', [4, 7])).toBe(false);
    expect(lotsOverlap('4-5', [4, 7])).toBe(true);
    expect(lotsOverlap(undefined, [4, 7])).toBe(true);
  });
});

describe('normaliseRef', () => {
  it('accepts references as people type them', () => {
    expect(normaliseRef(' q 1010 ')).toBe('Q1010');
    expect(normaliseRef('rl-1001')).toBe('RL1001');
  });
});

describe('partsDocument', () => {
  const list: PartsList = {
    id: 'technical-supplement/parts-trx', collection: 'technical-supplement', unit: 'TRX', pages: [57],
    attribution: { author: { name: 'Vertex Standard Co., Ltd.' }, url: '/parts/trx', title: 'FTDX5000 Technical Supplement — TRX Unit Parts List' },
    parts: [
      ...Array.from({ length: 30 }, (_, i) => ({ ref: `C${1000 + i}`, description: 'CHIP CAP.', value: '0.01uF', partNumber: 'K22174823', lot: '1-', side: 'A' as const, grid: 'B1', page: 57 })),
      { ref: 'Q1010', description: 'TRANSISTOR', maker: 'DTC114YUA T106', partNumber: 'G3070298', lot: '1-', side: 'A', grid: 'I5', page: 70 },
    ],
  };
  const doc = partsDocument(list);

  it('is an attributed official document that search and Ask treat like any other', () => {
    expect(doc).toMatchObject({ id: list.id, source: 'manual', authority: 'official', collection: 'technical-supplement', attribution: list.attribution });
  });

  it('cuts small chunks, each saying which unit, kind and place, with an anchor and page', () => {
    const chunks = chunkDocument(doc);
    const hit = chunks.find((c) => c.text.includes('Q1010'))!;
    expect(hit.text).toContain('Q1010: transistor, TRANSISTOR, DTC114YUA T106, part number G3070298, lots 1-, side A square I5');
    expect(hit.heading.join(' ')).toContain('TRX Unit');
    expect(hit.anchor).toBe('q1010'); // a new page starts a new block, named after its first row
    expect(hit.pages).toEqual([70]);
    expect(Math.max(...chunks.map((c) => c.text.length))).toBeLessThan(2500);
  });
});

describe('findParts', () => {
  const list = (id: string, parts: [string, string][]): PartsList => ({
    id: `technical-supplement/parts-${id}`, collection: 'technical-supplement', unit: id.toUpperCase(), pages: [1],
    attribution: { author: { name: 'V' }, url: `/parts/${id}`, title: id },
    parts: parts.map(([ref, partNumber]) => ({ ref, description: 'IC', partNumber, page: 1 })),
  });
  const lists = [list('trx', [['Q1010', 'G3070298'], ['Q1011', 'G1093232'], ['C1010', 'K22174823']]), list('dsp', [['Q7001', 'G1093232']])];
  const found = (q: string) => findParts(lists, q).map((f) => `${f.unit}/${f.ref}`);

  it('finds a reference as typed', () => expect(found('q 1010')).toEqual(['trx/Q1010']));
  it('offers the references that start with what was typed', () => expect(found('Q101')).toEqual(['trx/Q1010', 'trx/Q1011']));
  it('finds every use of a part number', () => expect(found('g1093232')).toEqual(['trx/Q1011', 'dsp/Q7001']));
  it('does not treat ordinary words or fragments as parts', () => {
    expect(found('roofing filter')).toEqual([]);
    expect(found('Q')).toEqual([]);
  });
});

describe('drawingsFor', () => {
  const drawing = (page: number, sides: ('A' | 'B')[], lots: [number, number | null]): Layout => ({ unit: 'trx', page, sides, lots, image: '' });
  const drawings = [drawing(47, ['A'], [1, 3]), drawing(48, ['B'], [1, 3]), drawing(55, ['A'], [8, null])];
  it('keeps the unit\'s drawings of the part\'s side and lots, newest first', () => {
    expect(drawingsFor(drawings, 'trx', { side: 'A', lot: '1-' }).map((d) => d.page)).toEqual([55, 47]);
    expect(drawingsFor(drawings, 'trx', { side: 'A', lot: '1-3' }).map((d) => d.page)).toEqual([47]);
    expect(drawingsFor(drawings, 'dsp', { side: 'A' })).toEqual([]);
  });
});
