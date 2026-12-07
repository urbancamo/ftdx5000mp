import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { linkText, slotsOf, type Block } from '@ftdx5000/corpus';
import { LIBRARY, type ManualSection } from '@ftdx5000/library';
import { EXCEPTIONS } from './exceptions.ts';
import { categoriesFor } from './categories.ts';
import { menu } from './menu.ts';
import { buildLinks, generatedFiles } from './record.ts';

const heading = (id: string, text: string): Block => ({ type: 'heading', level: 3, id, text, page: 1 });
const p = (text: string): Block => ({ type: 'p', text, page: 1 });
const section = (slug: string, blocks: Block[]): ManualSection => ({
  id: `operating-manual/${slug}`, source: 'manual', authority: 'official', collection: 'operating-manual',
  attribution: { author: { name: 'Y' }, url: `/library/operating-manual/${slug}`, title: slug },
  path: [], pages: [1], reviewed: false, figures: {}, blocks,
});
const items = section('items', [heading('menu-143', '**143 TUN DIAL STP**'), p('Steps for “143 TUN DIAL STP”.')]);
const spans = (build: ReturnType<typeof buildLinks>, id: string) => Object.values(build.sections[id] ?? {}).flat();

const build = buildLinks(LIBRARY, categoriesFor(LIBRARY), EXCEPTIONS);
const all = Object.values(build.sections).flatMap((s) => Object.values(s).flat());

describe('the link record', () => {
  it('links the first mention under each heading only', () => {
    const text = section('text', [p('See “143 TUN DIAL STP”.'), p('Again “143 TUN DIAL STP”.'), heading('a', 'A'), p('And “143 TUN DIAL STP”.')]);
    const b = buildLinks([items, text], [menu], []);
    expect(Object.keys(b.sections['operating-manual/text']!)).toEqual(['0:text', '3:text']);
    expect(b.entries[0]!.mentions.map((m) => [m.section, m.anchor, m.heading])).toEqual([
      ['operating-manual/text', null, null], ['operating-manual/text', 'a', 'A'],
    ]);
  });

  it('does not link an item inside its own description', () => {
    const b = buildLinks([items], [menu], []);
    expect(b.sections).toEqual({});
    expect(b.entries[0]!.mentions).toEqual([]);
  });

  it('skips a name that formatting splits in two', () => {
    const b = buildLinks([items, section('split', [p('**143** TUN DIAL STP')])], [menu], []);
    expect(b.sections).toEqual({});
    expect(b.skipped).toEqual(['operating-manual/split p1 “143 TUN DIAL STP”: split by formatting']);
  });

  it('suppresses and redirects by exception', () => {
    const text = section('text', [p('“143 TUN DIAL STP”')]);
    const quiet = buildLinks([items, text], [menu], [{ section: text.id, text: '143 TUN DIAL STP', action: 'suppress', reason: 'x' }]);
    expect(quiet.sections).toEqual({});
    const other = section('other', [heading('menu-144', '**144 TUN CW FINE**')]);
    const moved = buildLinks([items, other, text], [menu], [{ section: text.id, text: '143 TUN DIAL STP', action: { to: 'menu/144' }, reason: 'x' }]);
    expect(spans(moved, text.id).map((s) => s.to)).toEqual(['menu/144']);
  });

  it('links each menu-list row’s number', () => {
    expect(spans(build, 'operating-manual/menu-items-052-177').filter((s) => s.text === '143')).toEqual([expect.objectContaining({ to: 'menu/143' })]);
  });

  it('follows the name for the manual’s slip on page 133', () => {
    expect(spans(build, 'operating-manual/menu-groups-5')).toContainEqual(expect.objectContaining({ text: '142 TUN DIAL STP', to: 'menu/143' }));
  });

  it('records spans that read as their text, with targets that exist', () => {
    const keys = new Set(build.entries.map((e) => e.key));
    for (const [id, links] of Object.entries(build.sections)) {
      const s = LIBRARY.find((x) => x.id === id)!;
      expect(s.collection).toBe('operating-manual');
      for (const [at, list] of Object.entries(links)) {
        const [index, slot] = [Number(at.split(':')[0]), at.split(':')[1]];
        const text = slotsOf(s.blocks[index]!).find((x) => x.slot === slot)!.text;
        for (const span of list) {
          expect(linkText(text).slice(span.start, span.end)).toBe(span.text);
          if (!span.href) expect(keys).toContain(span.to);
        }
      }
    }
    for (const e of build.entries) {
      expect(LIBRARY.find((s) => s.id === e.home.section)!.blocks.some((b) => b.type === 'heading' && b.id === e.home.anchor)).toBe(true);
    }
  });

  it('links every page reference, repeats included', () => {
    expect(all.filter((s) => s.to.startsWith('page/'))).toHaveLength(69);
    expect(all.filter((s) => s.to.startsWith('menu/'))).toHaveLength(402);
  });

  it('suppresses a page reference by exception, but will not redirect one', () => {
    const text = section('text', [p('See page 122.')]);
    const pages = categoriesFor(LIBRARY);
    const quiet = buildLinks([items, text], pages, [{ section: text.id, text: 'page 122', action: 'suppress', reason: 'x' }]);
    expect(quiet.sections).toEqual({});
    expect(() => buildLinks([items, text], pages, [{ section: text.id, text: 'page 122', action: { to: 'menu/143' }, reason: 'x' }]))
      .toThrow(/cannot redirect/);
  });

  it('agrees with where the menu items beside the references are described', () => {
    // An independent check of the page destinations: a reference that follows a menu item names that item's page.
    const home = new Map(build.entries.map((e) => [e.key, e.home.page]));
    let checked = 0;
    for (const [id, links] of Object.entries(build.sections)) {
      const s = LIBRARY.find((x) => x.id === id)!;
      for (const [at, list] of Object.entries(links)) {
        const text = linkText(slotsOf(s.blocks[Number(at.split(':')[0])]!).find((x) => x.slot === at.split(':')[1])!.text);
        for (const span of list.filter((x) => x.to.startsWith('page/'))) {
          const before = menu.find(text, build.entries).found.filter((f) => f.end <= span.start && span.start - f.start <= 110);
          if (!before.length) continue;
          checked++;
          expect(before.map((f) => home.get(f.to)), `${id} ${span.text}`).toContain(Number(span.to.split('/')[1]));
        }
      }
    }
    expect(checked).toBeGreaterThan(25);
  });

  it('refuses an exception that matches nothing', () => {
    expect(() => buildLinks(LIBRARY, [menu], [{ section: 'operating-manual/transverter', text: 'no such', action: 'suppress', reason: 'x' }])).toThrow(/matches nothing/);
  });

  it('matches the committed files (run build-links after changing content)', () => {
    const files = generatedFiles(build);
    const at = (path: string) => new URL(`../../../library/${path}`, import.meta.url);
    for (const [path, text] of Object.entries(files)) {
      expect(existsSync(at(path)), path).toBe(true);
      expect(readFileSync(at(path), 'utf8') === text, path).toBe(true);
    }
    const committed = readdirSync(at('links/operating-manual/')).map((f) => `links/operating-manual/${f}`).sort();
    expect(committed).toEqual(Object.keys(files).filter((f) => f.startsWith('links/operating-manual/')).sort());
  });
});
