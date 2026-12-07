import { linkText, slotsOf } from './links.ts';

describe('link positions', () => {
  it('reads inline text as the reader sees it', () => {
    expect(linkText('Menu item “**143 TUN DIAL STP**”.\nNext')).toBe('Menu item “143 TUN DIAL STP”.\nNext');
  });

  it('names every linkable slot, headings included, and skips site notes', () => {
    expect(slotsOf({ type: 'list', ordered: false, items: ['a', 'b'] })).toEqual([{ slot: 'items.0', text: 'a' }, { slot: 'items.1', text: 'b' }]);
    expect(slotsOf({ type: 'table', header: ['h'], rows: [['x']], footnotes: ['f'] }).map((s) => s.slot)).toEqual(['header.0', 'rows.0.0', 'footnotes.0']);
    expect(slotsOf({ type: 'heading', level: 2, id: 'a', text: 'A' })).toEqual([{ slot: 'text', text: 'A' }]);
    expect(slotsOf({ type: 'note', tone: 'note', text: 't', by: { author: { name: 'n' }, url: '/', title: 't' } })).toEqual([]);
  });
});
