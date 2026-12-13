import { describe, expect, it } from 'vitest';
import { parsePartsPage, VL_PARTS } from './parts.ts';
import { partType } from '../../library/src/parts.ts';
import type { Word } from './pdf.ts';

const w = (x: number, y: number, text: string): Word => ({ text, x0: x, y0: y, x1: x + 5, y1: y + 7 });
const line = (y: number, ...cells: [number, string][]) => cells.map(([x, t]) => w(x, y, t));
// Positions as on printed page 57 (the REF header at x 67).
const page = [
  ...line(29, [505, 'TRX'], [547, 'Unit']),
  ...line(88, [67, 'REF'], [113, 'DESCRIPTION'], [198, 'VALUE'], [516, 'LOT']),
  ...line(99, [99, 'PCB'], [118, 'with'], [134, 'Components'], [414, 'CS2071701'], [465, 'USA']),
  ...line(234, [62, 'C'], [70, '1009'], [99, 'CHIP'], [121, 'CAP.'], [193, '0.01uF'], [241, '50V'], [278, 'B'], [306, 'GRM188B11H103KA01D'], [414, 'K22174823'], [516, '1-'], [540, 'A'], [564, 'B1']),
  ...line(243, [62, 'J'], [70, '1003'], [99, 'CONNECTOR'], [306, 'LPR6520-3502F'], [414, 'P1091297'], [465, 'W/O'], [483, 'CE'], [496, 'LABEL'], [516, '8-10']),
  ...line(765, [56, 'FT'], [102, 'Series'], [131, 'Technical'], [176, 'Supplement'], [542, 'TRX-13']),
];

describe('parsePartsPage', () => {
  it('reads each row with a reference into its columns', () => {
    const { unit, parts, skipped } = parsePartsPage(page, 57);
    expect(unit).toBe('TRX');
    expect(parts).toEqual([
      { ref: 'C1009', description: 'CHIP CAP.', value: '0.01uF', rating: '50V', tolerance: 'B', maker: 'GRM188B11H103KA01D', partNumber: 'K22174823', lot: '1-', side: 'A', grid: 'B1', page: 57 },
      { ref: 'J1003', description: 'CONNECTOR', maker: 'LPR6520-3502F', partNumber: 'P1091297', version: 'W/O CE LABEL', lot: '8-10', page: 57 },
    ]);
    // Board assemblies have no reference; nothing else on the page is dropped silently.
    expect(skipped).toEqual(['PCB with Components CS2071701 USA']);
  });
});

describe('partType', () => {
  it('names the kind of part from its reference and description', () => {
    expect(partType('C1009', 'CHIP CAP.')).toBe('capacitor');
    expect(partType('Q1010', 'TRANSISTOR')).toBe('transistor');
    expect(partType('Q1001', 'IC')).toBe('integrated circuit');
    expect(partType('RL1001', 'RELAY')).toBe('relay');
    expect(partType('D1018', 'DIODE')).toBe('diode');
  });
});

describe('a VL-1000 parts-list page', () => {
  const at = (text: string, x0: number, y0: number) => ({ text, x0, y0, x1: x0 + 10, y1: y0 + 8 });
  const header = (xs: [string, number][]) => xs.map(([t, x]) => at(t, x, 90));
  const words = [
    at('ANT-SW', 400, 30), at('Unit', 500, 30),
    ...header([['REF.', 50], ['DESCRIPTION', 93], ['VALUE', 179], ['WV', 228], ['TOL.', 257], ["MFGR’S", 306], ['YAESU', 391], ['VERS.', 444], ['LOT.', 479], ['LAY', 501]]),
    at('PCB', 78, 100), at('with', 97, 100),
    at('C', 46, 110), at('7001', 54, 110), at('CHIP', 77, 110), at('CAP.', 99, 110), at('0.01uF', 170, 110), at('50V', 221, 110), at('B', 253, 110),
    at('GRM40B103M50PT', 284, 110), at('K22170817', 392, 110), at('1-', 481, 110),
  ];

  it('reads the columns from where this manual sets them', () => {
    const { unit, parts, skipped } = parsePartsPage(words, 96, VL_PARTS);
    expect(unit).toBe('ANT-SW');
    expect(parts).toEqual([{
      ref: 'C7001', description: 'CHIP CAP.', value: '0.01uF', rating: '50V', tolerance: 'B', maker: 'GRM40B103M50PT',
      partNumber: 'K22170817', lot: '1-', page: 96,
    }]);
    expect(skipped).toEqual(['PCB with']);
  });
});
