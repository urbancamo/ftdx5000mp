import { LIBRARY } from '@ftdx5000/library';
import { menu, namesOf } from './menu.ts';

const E = menu.entries(LIBRARY);
const to = (s: string) => menu.find(s, E, { section: '', code: [] }).found.map((f) => [s.slice(f.start, f.end), f.to, f.note ?? null]);

describe('menu items in the operating manual', () => {
  it('has all 177 items, each with its menu-list facts', () => {
    expect(E).toHaveLength(177);
    expect(E.every((e) => e.facts.filter((f) => f.label !== 'Note' && f.label !== 'CAT command').length === 4)).toBe(true);
    expect(E.find((e) => e.key === 'menu/143')).toMatchObject({ name: '143 TUN DIAL STP', home: { section: 'operating-manual/menu-groups-5', anchor: 'menu-143', page: 133 } });
  });

  it('keeps the menu list’s footnotes with the rows that carry their markers', () => {
    const notes = (id: string) => E.find((e) => e.id === id)!.facts.filter((f) => f.label === 'Note').map((f) => f.value);
    expect(notes('007')).toEqual(['¹ Requires optional DMU-2000 Data Management Unit.']);
    expect(notes('043')).toEqual(['² Requires optional RF μTuning Kit.']);
    expect(notes('132')).toEqual(['¹ Requires optional DMU-2000 Data Management Unit.']);
    expect(notes('143')).toEqual([]);
    expect(E.filter((e) => e.facts.some((f) => f.label === 'Note'))).toHaveLength(14);
  });

  it('cites each menu-list row at its table, not at the heading before it', () => {
    expect(E.find((e) => e.id === '001')!.facts[0]!.at).toMatchObject({ section: 'operating-manual/menu-mode-using', anchor: 'table-p117', page: 117 });
    expect(E.find((e) => e.id === '143')!.facts[0]!.at).toMatchObject({ section: 'operating-manual/menu-items-052-177', anchor: 'table-p119', page: 119 });
  });

  it('gives no name to two items', () => {
    const owners = new Map<string, Set<string>>();
    for (const e of E) for (const n of namesOf(e)) owners.set(n, (owners.get(n) ?? new Set()).add(e.key));
    expect([...owners].filter(([, keys]) => keys.size > 1)).toEqual([]);
  });

  it('links by number and name', () => {
    expect(to('via Menu item “143 TUN DIAL STP”.')).toEqual([['143 TUN DIAL STP', 'menu/143', null]]);
  });

  it('accepts known spellings, including the menu list’s own', () => {
    expect(to('“170 TGEN BAIS”')).toEqual([['170 TGEN BAIS', 'menu/170', null]]);
    expect(to('“143 TUN DIAL STEP”')[0]![1]).toBe('menu/143');
    expect(to('“151 TUNE MY BAND”')[0]![1]).toBe('menu/151');
    expect(to('043 GENE T DIAL')[0]![1]).toBe('menu/043');
    expect(to('“079 F3E MICGAIN”')[0]![1]).toBe('menu/079');
    expect(to('“096 RTTY OUT LEVEL”')[0]![1]).toBe('menu/096');
  });

  it('follows the name where the printed number is wrong, and says so', () => {
    expect(to('“142 TUN DIAL STP”')).toEqual([['142 TUN DIAL STP', 'menu/143', 'The manual prints 142; the item with this name is 143 (site note).']]);
    expect(to('“152 TAUD EQ1 LVL” and “153 TAUD EQ1 BW”').map((r) => r[1])).toEqual(['menu/153', 'menu/154']);
  });

  it('leaves other numbers alone', () => {
    for (const s of ['set this menu to 100 MHz', 'a 144 MHz transverter', 'the 1290 / AUNO choice', 'step 100 Hz']) expect(to(s)).toEqual([]);
    expect(menu.find('Menu items (#025 ~ 029)', E, { section: '', code: [] }).skipped).toEqual([{ text: '#025', reason: 'number without a name' }]);
  });

  it('wants the whole name, and reports what looks like an item but matches none', () => {
    expect(to('143 TUN DIAL STPX')).toEqual([]);
    expect(menu.find('“143 TUN DIAL XYZ”', E, { section: '', code: [] }).skipped).toEqual([{ text: '143 TUN DIAL XYZ', reason: 'no item has this name' }]);
  });
});
