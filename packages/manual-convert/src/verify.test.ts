import { keyedRowCheck, unaligned, words } from './verify.ts';
import { parseMenuPage } from './menu-table.ts';

describe('words', () => {
  it('drops hyphens so line-break hyphenation and real hyphens agree', () => {
    expect(words('PL-259 and PL259')).toEqual(['pl259', 'and', 'pl259']);
  });
  it('ignores circled callout numbers and splits footnote marks', () => {
    expect(words('① [POWER] Switch COLOR¹')).toEqual(['power', 'switch', 'color', '1']);
  });
});

describe('unaligned', () => {
  const pdf = words('if the SWR is greater than 3:1 the tuner may not cope with 2 bands');
  it('passes text that follows the PDF in order', () => {
    expect(unaligned(words('greater than 3:1 the tuner'), pdf)).toEqual([]);
  });
  it('catches a substituted number even when it appears elsewhere on the page', () => {
    expect(unaligned(words('greater than 2:1 the tuner'), pdf)).toHaveLength(1);
  });
  it('accepts a word the text layer split around an inline icon', () => {
    expect(unaligned(words('appears in the display'), words('appears in the dis play'))).toEqual([]);
  });
});

const LAYOUT = `
 NO. GROUP   MENU FUNCTION    AVAILABLE VALUES                                 DEFAULT SETTING
 007 DISP    COLOR1          BLUE1(COOL BLUE) / BLUE2(CONTRAST BLUE) /        BLUE1
                              WHITE(FLASH WHITE)                               (COOL BLUE)
 022 KEY     BEACON           OFF/1s~240s (sec) (1sec step)                    OFF
                              270s~690s (sec) (30sec step)
 031 GENE    BEEP LVL         0 ~ 100                                          40
1: Requires optional DMU-2000 Data Management Unit.
`;

describe('parseMenuPage', () => {
  const { rows, footnotes } = parseMenuPage(LAYOUT);
  it('reads rows, joining wrapped cells', () => {
    expect(rows.map((r) => r.no)).toEqual(['007', '022', '031']);
    expect(rows[0]).toMatchObject({ fn: 'COLOR¹', values: 'BLUE1(COOL BLUE) / BLUE2(CONTRAST BLUE) / WHITE(FLASH WHITE)', dflt: 'BLUE1 (COOL BLUE)' });
    expect(rows[1]!.values).toBe('OFF/1s~240s (sec) (1sec step)\n270s~690s (sec) (30sec step)');
  });
  it('reads footnotes', () => {
    expect(footnotes).toEqual(['¹ Requires optional DMU-2000 Data Management Unit.']);
  });
});

describe('keyedRowCheck', () => {
  const rows = parseMenuPage(LAYOUT).rows.map((r) => [r.no, r.group, r.fn, r.values, r.dflt]);
  it('passes rows that match their printed lines', () => {
    expect(keyedRowCheck(rows, LAYOUT)).toEqual([]);
  });
  it('names the row with a wrong value', () => {
    const bad = rows.map((r) => [...r]);
    bad[2]![4] = '50';
    expect(keyedRowCheck(bad, LAYOUT)).toEqual(['row “031”: ours has [50], PDF has [40]']);
  });
});
