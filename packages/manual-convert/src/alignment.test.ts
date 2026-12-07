import { describe, expect, it } from 'vitest';
import { addNotes, chartTable, convertPage, tableFrom, type Box } from './alignment.ts';
import type { Word } from './pdf.ts';

/** Words of one printed line: [x0, x1, text]; heights as the manual sets them. */
const line = (y: number, h: number, ...ws: [number, number, string][]): Word[] => ws.map(([x0, x1, text]) => ({ x0, x1, y0: y - h, y1: y, text }));
const BULLET = '';

describe('convertPage', () => {
  // An even page: bullets at x 28, their text at 45, the column's right edge at 285.
  const words = [
    ...line(47, 18.1, [28, 100, 'Alignment']),
    ...line(73, 14.1, [28, 200, 'Local Adjustment']),
    ...line(87, 10.9, [28, 200, '2nd Local Adjustment']),
    ...line(101, 14.3, [28, 36, BULLET], [45, 285, 'Rotate the (VFO-']),
    ...line(115, 11, [45, 285, 'B) knob to de-']),
    ...line(129, 11, [45, 150, 'flect it.']),
    ...line(143, 14.3, [28, 36, BULLET], [45, 220, 'Set the controls:']),
    ...line(157, 11, [45, 140, '[IPO] button: AMP1']),
    ...line(171, 11, [45, 140, '[ATT] button: OFF']),
    ...line(778, 11.1, [28, 90, 'ALIGNMENT-4']),
  ];

  it('makes headings, and steps that keep wrapped lines together and separate lines apart', () => {
    expect(convertPage(words, 20)).toEqual([
      { type: 'heading', level: 2, id: 'local-adjustment', text: 'Local Adjustment', page: 20 },
      { type: 'heading', level: 3, id: '2nd-local-adjustment', text: '2nd Local Adjustment', page: 20 },
      { type: 'list', ordered: false, page: 20, items: ['Rotate the (VFO-B) knob to deflect it.', 'Set the controls:\n[IPO] button: AMP1\n[ATT] button: OFF'] },
    ]);
  });

  it('reads small capitals as part of a heading, and the italic size as a sub-heading', () => {
    const out = convertPage([...line(87, 10.91, [28, 33, 'I']), ...line(86, 7.65, [33.2, 45, 'DD']), ...line(87, 10.91, [48, 70, 'Meter']), ...line(101, 11.96, [28, 90, 'OCXO'], [93, 120, 'Only'])], 20);
    expect(out.map((b) => b.type === 'heading' && [b.level, b.text])).toEqual([[3, 'IDD Meter'], [4, 'OCXO Only']]);
  });

  it('does not let a figure in the other column narrow this one', () => {
    const words = [...line(101, 14.3, [28, 36, BULLET], [45, 277, 'Select the']), ...line(115, 11, [45, 120, 'parameter.'])];
    expect(convertPage(words, 20, [{ box: [300, 80, 570, 200] }])[0]).toMatchObject({ items: ['Select the parameter.'] });
    const short = [...line(101, 14.3, [28, 36, BULLET], [45, 190, 'Connect it to']), ...line(115, 11, [45, 120, 'the jack.'])];
    expect(convertPage(short, 20, [{ box: [200, 80, 270, 140] }])[0]).toMatchObject({ items: ['Connect it to the jack.'] });
  });

  it('puts a one-column figure after that column\u2019s text, and a full-width one at the end of the page', () => {
    const words = [...line(101, 14.3, [28, 36, BULLET], [45, 90, 'Left.']), ...line(101, 14.3, [306, 314, BULLET], [323, 380, 'Right.'])];
    const figures = [{ box: [40, 200, 260, 400] as Box, name: 'left', alt: 'l' }, { box: [40, 500, 560, 700] as Box, name: 'wide', alt: 'w' }];
    expect(convertPage(words, 20, figures).map((b) => (b.type === 'figure' ? b.src : b.type))).toEqual(['list', 'figures/left.png', 'list', 'figures/wide.png']);
  });

  it('leaves out words inside a figure', () => {
    const out = convertPage([...words, ...line(300, 7.4, [60, 90, 'TP4012'])], 20, [{ box: [50, 250, 200, 350] }]);
    expect(JSON.stringify(out)).not.toContain('TP4012');
  });
});

describe('addNotes', () => {
  const blocks = [
    { type: 'list' as const, ordered: false, items: ['One.', 'Press d40.', 'Three.'], page: 40 },
    { type: 'table' as const, header: ['Menu'], rows: [['05-04 M-RF6k']], page: 40 },
  ];
  it('puts each attributed note straight after the step or table it is about', () => {
    const out = addNotes(blocks, [{ after: 'd40', text: 'a' }, { after: '05-04 M-RF6k', text: 'b' }]);
    expect(out.map((b) => (b.type === 'list' ? b.items.join(' ') : b.type === 'note' ? b.text : b.type))).toEqual(['One. Press d40.', 'a', 'Three.', 'table', 'b']);
    expect(out[1]).toMatchObject({ type: 'note', page: 40, by: { author: { name: 'FTDX5000MP Information Repository' }, url: '/about' } });
  });
  it('fails loudly if the text a note is about has gone', () => {
    expect(() => addNotes(blocks, [{ after: 'nowhere', text: 'x' }])).toThrow(/nowhere/);
  });
});

describe('tableFrom', () => {
  it('finds columns from the body and puts each word in its cell, rejoining small capitals', () => {
    const words = [
      ...line(10, 6.5, [52, 55, 'A'], [55.2, 90, 'LIGNMENT'], [110, 135, 'VFO-A'], [137, 140, 'F'], [140.2, 165, 'REQUENCY']),
      ...line(20, 6.4, [62, 78, '02-01'], [80, 96, 'M-L1.8'], [118, 135, '1.850'], [137, 150, 'MHz']),
      ...line(30, 6.4, [65, 78, '02-03'], [80, 92, 'M-L7'], [118, 135, '7.100'], [137, 150, 'MHz']),
    ];
    expect(tableFrom(words)).toEqual({ header: ['Alignment', 'VFO-A Frequency'], rows: [['02-01 M-L1.8', '1.850 MHz'], ['02-03 M-L7', '7.100 MHz']] });
  });
});

describe('chartTable', () => {
  it('reads rows by column position and labels each group once, ignoring the sideways label', () => {
    const words = [
      ...line(20, 6.4, [68, 81, '16-01'], [83, 102, '200F1.8'], [105, 118, '16-02'], [184, 193, '200'], [195, 200, 'W']),
      ...line(23, 2.5, [61, 64, 'Z']),
      ...line(29, 6.4, [68, 81, '16-04'], [83, 102, '100F1.8'], [105, 118, '16-05'], [184, 193, '100'], [195, 200, 'W']),
    ];
    const chart = { box: [55, 0, 300, 100] as Box, header: ['Band', 'Menu', 'Menu', 'Watt', 'Rest'], columns: [65, 103, 181, 240], key: /^16-/, group: { size: 5, labels: ['1.9 MHz'] } };
    expect(chartTable(words, chart).rows).toEqual([['1.9 MHz', '16-01 200F1.8', '16-02', '200 W', ''], ['', '16-04 100F1.8', '16-05', '100 W', '']]);
  });
});
