import { LIBRARY } from '@ftdx5000/library';
import { pageReferences } from './pages.ts';

const P = pageReferences(LIBRARY);
const to = (s: string) => P.find(s, [], { section: 'operating-manual/x', code: [] }).found.map((f) => [s.slice(f.start, f.end), f.to, f.href]);

describe('page references', () => {
  it('links a page to the section that holds it', () => {
    expect(to('See page 122 for details.')).toEqual([['page 122', 'page/122', '/library/operating-manual/menu-groups-1#page-122']]);
  });

  it('links each of a pair', () => {
    expect(to('See pages 11 and 12 for details.').map((r) => r[0])).toEqual(['pages 11', '12']);
  });

  it('leaves pages it cannot be sure of, and says why', () => {
    expect(P.find('see page 999', [], { section: 'operating-manual/x', code: [] }).skipped).toEqual([{ text: 'page 999', reason: 'no section has this page' }]);
    for (const s of ['see page 999', 'see page 5 of the DMU-2000 manual', 'see the FH-2 manual, page 3']) expect(to(s)).toEqual([]);
    expect(to('described in this manual, beginning on page 116')).toHaveLength(1);
    expect(to('shown on page 15 of this manual')).toHaveLength(1);
  });
});
