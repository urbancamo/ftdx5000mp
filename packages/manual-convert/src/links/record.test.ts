import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { linkText, slotsOf, type Block } from '@ftdx5000/corpus';
import { LIBRARY, type ManualSection } from '@ftdx5000/library';
import { EXCEPTIONS } from './exceptions.ts';
import { categoriesFor } from './categories.ts';
import { menu } from './menu.ts';
import { pageReferences } from './pages.ts';
import { LINKED, buildLinks, generatedFiles } from './record.ts';
import type { Category } from './types.ts';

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
  it('links every mention, and records each heading it is mentioned under once', () => {
    const text = section('text', [p('See “143 TUN DIAL STP”.'), p('Again “143 TUN DIAL STP”, “143 TUN DIAL STP”.'), heading('a', 'A'), p('And “143 TUN DIAL STP”.')]);
    const b = buildLinks([items, text], [menu], []);
    expect(Object.entries(b.sections['operating-manual/text']!).map(([k, v]) => [k, v.length]))
      .toEqual([['0:text', 1], ['1:text', 2], ['3:text', 1]]);
    expect(b.entries[0]!.mentions.map((m) => [m.section, m.anchor, m.heading])).toEqual([
      ['operating-manual/text', null, null], ['operating-manual/text', 'a', 'A'],
    ]);
  });

  it('links an item’s own heading, but not the words under it, and counts neither as a mention', () => {
    const b = buildLinks([items], [menu], []);
    expect(Object.keys(b.sections['operating-manual/items']!)).toEqual(['0:text']);
    expect(b.entries[0]!.mentions).toEqual([]);
  });

  it('links a name in someone else’s heading, and records it as a mention there', () => {
    const text = section('text', [heading('a', 'Using “143 TUN DIAL STP”')]);
    const b = buildLinks([items, text], [menu], []);
    expect(spans(b, text.id).map((s) => s.text)).toEqual(['143 TUN DIAL STP']);
    expect(b.entries[0]!.mentions.map((m) => [m.section, m.anchor])).toEqual([[text.id, 'a']]);
  });

  it('skips a name that formatting splits in two', () => {
    const b = buildLinks([items, section('split', [p('**143** TUN DIAL STP')])], [menu], []);
    expect(b.sections['operating-manual/split']).toBeUndefined();
    expect(b.skipped).toEqual(['operating-manual/split p1 “143 TUN DIAL STP”: split by formatting']);
  });

  it('suppresses and redirects by exception', () => {
    const text = section('text', [p('“143 TUN DIAL STP”')]);
    const quiet = buildLinks([items, text], [menu], [{ section: text.id, text: '143 TUN DIAL STP', action: 'suppress', reason: 'x' }]);
    expect(quiet.sections[text.id]).toBeUndefined();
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
      expect(Object.keys(LINKED)).toContain(s.collection);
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
      for (const d of [e.home, ...(e.also ?? [])]) {
        const s = LIBRARY.find((x) => x.id === d.section);
        expect(s, e.key).toBeDefined();
        if (d.anchor !== null) expect(s!.blocks.some((b) => b.type === 'heading' && b.id === d.anchor), e.key).toBe(true);
      }
    }
  });

  it('links every page reference, repeats included', () => {
    const manual = Object.entries(build.sections).filter(([id]) => id.startsWith('operating-manual/'))
      .flatMap(([, s]) => Object.values(s).flat());
    expect(manual.filter((s) => s.to.startsWith('page/'))).toHaveLength(81);
    expect(manual.filter((s) => s.to.startsWith('menu/'))).toHaveLength(593);
  });

  it('suppresses a page reference by exception, but will not redirect one', () => {
    const text = section('text', [p('See page 122.')]);
    const pages = [pageReferences(LIBRARY)];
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
          const before = menu.find(text, build.entries.filter((e) => e.category === 'menu'), { section: id, code: [] }).found.filter((f) => f.end <= span.start && span.start - f.start <= 110);
          if (!before.length) continue;
          checked++;
          expect(before.map((f) => home.get(f.to)), `${id} ${span.text}`).toContain(Number(span.to.split('/')[1]));
        }
      }
    }
    expect(checked).toBeGreaterThan(25);
  });

  const thing = (once?: 'section', tables?: boolean): Category => ({
    id: 'thing', once, tables,
    entries: () => [{
      key: 'thing/x', category: 'thing', id: 'x', name: 'X', facts: [],
      home: { section: 'operating-manual/home', anchor: 'own', heading: 'Own' },
      also: [{ section: 'operating-manual/other', anchor: null, heading: null }],
    }],
    find: (plain) => ({ found: [...plain.matchAll(/X(?: Y)?/g)].map((m) => ({ start: m.index, end: m.index + m[0].length, to: 'thing/x' })), skipped: [] }),
  });
  const h2 = (id: string): Block => ({ type: 'heading', level: 2, id, text: id, page: 1 });

  it('does not link a thing anywhere in its own description, subheadings and other descriptions included', () => {
    const home = section('home', [h2('own'), p('X'), heading('sub', 'Sub'), p('X'), h2('next'), p('X')]);
    const other = section('other', [p('X')]);
    const b = buildLinks([home, other], [thing()], []);
    expect(Object.keys(b.sections)).toEqual(['operating-manual/home']);
    expect(Object.keys(b.sections['operating-manual/home']!)).toEqual(['5:text']);
    // A heading that names it leads to its page, wherever the heading is.
    const named = section('home', [{ type: 'heading', level: 2, id: 'own', text: 'X', page: 1 }, p('X')]);
    expect(Object.keys(buildLinks([named], [thing()], []).sections[named.id]!)).toEqual(['0:text']);
  });

  it('can link once per section, and keep out of tables', () => {
    const text = section('text', [
      { type: 'table', header: ['X'], rows: [['X']], page: 1 }, h2('a'), p('X'), h2('b'), p('X'),
    ]);
    expect(Object.keys(buildLinks([text], [thing('section', false)], []).sections['operating-manual/text']!)).toEqual(['2:text']);
    expect(Object.keys(buildLinks([text], [thing()], []).sections['operating-manual/text']!)).toEqual(['0:header.0', '0:rows.0.0', '2:text', '4:text']);
  });

  it('does not let a heading use up a section’s one link', () => {
    const text = section('text', [{ type: 'heading', level: 2, id: 'a', text: 'X', page: 1 }, p('X'), p('X')]);
    expect(Object.keys(buildLinks([text], [thing('section')], []).sections[text.id]!)).toEqual(['0:text', '1:text']);
  });

  it('links the control a heading is about', () => {
    const controls = Object.values(build.sections['operating-manual/front-panel-controls-5']!).flat();
    const s = LIBRARY.find((x) => x.id === 'operating-manual/front-panel-controls-5')!;
    const at = s.blocks.findIndex((b) => b.type === 'heading' && b.id === 'clear-switch');
    expect(build.sections[s.id]![`${at}:text`]).toEqual([expect.objectContaining({ text: '[CLEAR]', to: 'control/clear' })]);
    expect(controls.length).toBeGreaterThan(10);
  });

  it('does not take a pinout’s heading for the mode of the same name', () => {
    expect(Object.values(build.sections['operating-manual/connector-pinouts'] ?? {}).flat().filter((s) => s.to.startsWith('mode/'))).toEqual([]);
  });

  it('links a display icon only as a whole', () => {
    const icons = section('icons', [p('The `X Y` icon'), h2('a'), p('The `X Z` icon')]);
    const b = buildLinks([icons], [thing()], []);
    expect(spans(b, icons.id).map((s) => s.text)).toEqual(['X Y']);
    expect(b.skipped).toEqual(['operating-manual/icons p1 “X”: split by formatting']);
  });

  it('narrows an exception to one heading', () => {
    const text = section('text', [h2('a'), p('“143 TUN DIAL STP”'), h2('b'), p('“143 TUN DIAL STP”')]);
    const b = buildLinks([items, text], [menu], [{ section: text.id, under: 'b', text: '143 TUN DIAL STP', action: 'suppress', reason: 'x' }]);
    expect(Object.keys(b.sections[text.id]!)).toEqual(['1:text']);
  });

  it('does not follow the manual’s slips that name the wrong control', () => {
    const under = (id: string, anchor: string) => {
      const s = LIBRARY.find((x) => x.id === `operating-manual/${id}`)!;
      const from = s.blocks.findIndex((x) => x.type === 'heading' && x.id === anchor);
      let to = s.blocks.findIndex((x, i) => i > from && x.type === 'heading');
      if (to < 0) to = s.blocks.length;
      return Object.entries(build.sections[s.id] ?? {})
        .filter(([k]) => Number(k.split(':')[0]) > from && Number(k.split(':')[0]) < to)
        .flatMap(([, list]) => list.map((x) => x.to));
    };
    for (const [section, anchor, wrong] of [
      ['front-panel-controls-3', 'pitch-knob', 'control/speed'], ['front-panel-controls-3', 'delay-knob', 'control/speed'],
      ['cw-convenience', 'cw-pitch-adjustment', 'control/proc-knob'],
      ['notch-dnr-dnf-nar-nb', 'vfo-a-dnr-operation', 'control/notch'], ['notch-dnr-dnf-nar-nb', 'vfo-b-dnr-operation', 'control/notch'],
      ['front-panel-controls-6', 'vfo-b-dial-lock', 'control/rx-clar'],
      ['agc-mute-audio-filter', 'vfo-a-agc-selection', 'feature/att'], ['agc-mute-audio-filter', 'vfo-b-agc-selection', 'feature/att'],
    ] as const) expect(under(section, anchor), `${section}#${anchor}`).not.toContain(wrong);
    // The same names elsewhere in those sections are right, and stay.
    expect(under('notch-dnr-dnf-nar-nb', 'vfo-a-if-notch-operation')).toContain('control/notch');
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
    for (const publication of Object.keys(LINKED)) {
      const committed = readdirSync(at(`links/${publication}/`)).map((f) => `links/${publication}/${f}`).sort();
      expect(committed).toEqual(Object.keys(files).filter((f) => f.startsWith(`links/${publication}/`)).sort());
    }
  });
});

describe('links in the SM-5000 manual', () => {
  const own = Object.entries(build.sections).filter(([id]) => id.startsWith('station-monitor/'))
    .flatMap(([id, s]) => Object.values(s).flat().map((span) => ({ ...span, section: id })));
  const to = (target: string) => own.filter((s) => s.to === target);

  it('links the transceiver’s controls and menu items it names', () => {
    expect(own.filter((s) => s.section === 'station-monitor/spectrum-scope' && s.text === '[SELECT]').length).toBeGreaterThan(10);
    for (const target of ['control/c-s', 'control/dim', 'menu/011', 'menu/108']) expect(to(target).length, target).toBeGreaterThan(0);
  });

  it('sends its page references to its own pages', () => {
    const pages = own.filter((s) => s.href);
    expect(pages.map((s) => s.text)).toEqual(['page 6', 'page 7', 'page 4', 'page 3']);
    for (const s of pages) expect(s.href).toMatch(/^\/library\/station-monitor\/[a-z-]+#page-\d$/);
  });

  it('does not link the monitor to itself, its own switches or its own jacks', () => {
    expect(to('accessory/sm-5000')).toEqual([]);
    expect(own.filter((s) => /MUTE|CONTRAST|A\+B|PGM/.test(s.text))).toEqual([]);
    // Only a jack said to be the transceiver's: the monitor has V-AF and +13.8V jacks of its own.
    expect(own.filter((s) => s.to.startsWith('connector/')).map((s) => s.text).sort()).toEqual(['+13.8V', 'DMU', 'V-AF']);
  });

  it('leaves the scope’s own “ATT” setting alone', () => {
    expect(to('feature/att')).toEqual([]);
  });

  it('records the places so a reference page can list them', () => {
    const cs = build.entries.find((e) => e.key === 'control/c-s')!;
    expect(cs.mentions.some((m) => m.section === 'station-monitor/spectrum-scope')).toBe(true);
  });
});

describe('links in the Technical Supplement', () => {
  const own = Object.entries(build.sections).filter(([id]) => id.startsWith('technical-supplement/'))
    .flatMap(([, s]) => Object.values(s).flat());
  const count = (text: string, to: string) => own.filter((s) => s.text === text && s.to === to).length;

  it('links the controls the alignment procedures name', () => {
    expect(count('[SELECT]', 'control/select')).toBeGreaterThan(100);
    for (const key of ['[1(1.8)]', '[2(3.5)]', '[3(7)]']) expect(count(key, 'control/band'), key).toBeGreaterThan(30);
    expect(count('109 RGEN IF OUT', 'menu/109')).toBe(1);
  });

  it('links its spellings of two jacks', () => {
    expect(count('ANT 1', 'connector/ant')).toBeGreaterThan(20);
    expect(count('EXT SP', 'connector/ext-spkr')).toBe(8);
  });

  it('does not take the RF AGC circuit for the AGC setting', () => {
    expect(own.filter((s) => s.to === 'feature/agc')).toEqual([]);
  });

  it('leaves names the transceiver has no control for', () => {
    expect(own.filter((s) => /^\[(FLT|SUB\(VFO-B\)|ANT 1\/2|MNU)\]$/.test(s.text))).toEqual([]);
  });
});

describe('links in the SCU-17 manual', () => {
  const own = Object.entries(build.sections).filter(([id]) => id.startsWith('scu-17/'))
    .flatMap(([id, s]) => Object.entries(s).flatMap(([slot, list]) => list.map((span) => ({ ...span, id, slot }))));

  it('links its page reference, the modes it names and the transceiver’s two jacks, and nothing of its own', () => {
    // Not “USB” (the bus, not the sideband mode), nor its audio output attenuator, nor its own jacks and indicators.
    expect(own.map((s) => `${s.id.replace('scu-17/', '')} ${s.text} ${s.to}`).sort()).toEqual([
      'controls-connections page 15 page/15',
      'introduction PSK mode/psk',
      'introduction RTTY mode/rtty',
      'system-setup-ftdx5000 PACKET connector/packet',
      'system-setup-ftdx5000 RTTY connector/rtty',
    ]);
    expect(own.find((s) => s.text === 'page 15')!.href).toBe('/library/scu-17/ptt-fsk-attenuator#page-15');
  });
});

describe('links in the DMU-2000 manual', () => {
  const own = Object.entries(build.sections).filter(([id]) => id.startsWith('dmu-2000/'))
    .flatMap(([id, s]) => Object.entries(s).flatMap(([slot, list]) => list.map((span) => ({ ...span, id, slot }))));

  it('sends its own page references to its own pages, and nothing to itself or to another manual’s page numbers', () => {
    expect(own.find((s) => s.text === 'page 31')?.href).toBe('/library/dmu-2000/log-book#page-31');
    // “see page 122 of the FTDX5000 Operation Manual” is not this booklet’s page 122.
    expect(own.filter((s) => /^page (109|112|116|122)$/i.test(s.text))).toEqual([]);
    expect(own.filter((s) => s.to === 'accessory/dmu-2000')).toEqual([]);
  });

  // The [KEY] tables, one on most pages, name the FTDX5000’s band keys: checked as a group, the rest one by one.
  const bandKey = /^\[[\d.]+\([1-8]\)\]$/;

  it('links the band keys in its key tables to the [BAND] keys', () => {
    expect([...new Set(own.filter((s) => bandKey.test(s.text)).map((s) => s.to))]).toEqual(['control/band']);
  });

  it('links nothing of another radio’s or of its own switches and controls', () => {
    const found = own.filter((s) => !bandKey.test(s.text))
      .map((s) => `${s.id.replace('dmu-2000/', '')} ${s.text} ${s.to}`);
    expect([...new Set(found)].sort()).toEqual([
      'audio-scope CONTOUR feature/contour',
      'audio-scope IF Notch feature/if-notch',
      'audio-scope Parametric Microphone Equalizer feature/mic-equalizer',
      'audio-scope Speech Processor feature/speech-processor',
      'audio-scope WIDTH feature/width',
      'external-monitor-operation [ENT] control/band',
      'great-circle-map 014 DISP RTR STU menu/014',
      'local-time-format Page 6 page/6',
      'log-book-config CW mode/cw',
      'log-book-config page 31 page/31',
      'log-book-config page 34 page/34',
      'log-book-entries page 31 page/31',
      'log-book-entries page 34 page/34',
      'log-book-files page 31 page/31',
      'menu-mode [ENT] control/band',
      'menu-mode [MENU] control/menu',
      'menu-mode [POWER] control/power',
      'menu-mode [SELECT] control/select',
      'monitor-display Clarifier feature/clarifier',
      'monitor-display IF Shift feature/if-shift',
      'monitor-display VRF feature/vrf',
      'oscilloscope CW mode/cw',
      'oscilloscope [MONI] control/moni-switch',
      'please-read-first [ENT] control/band',
      'scope-ctr-mode 016 DISP QMB MKR menu/016',
      'scope-ctr-mode QMB feature/qmb',
      'scope-fix-mode 131 SCP 1.8 FIX menu/132',
      'scope-fix-mode 141 SCP 50.0 FIX menu/142',
      'scope-fix-mode [MENU] control/menu',
      'scope-fix-mode [SELECT] control/select',
      'scope-fix-mode page 22 page/22',
      'spectrum-scope 131 SCP 1.8 FIX menu/132',
      'spectrum-scope 141 SCP 50.0 FIX menu/142',
      'spectrum-scope [MENU] control/menu',
      'spectrum-scope [SELECT] control/select',
      'swept-swr [RF PWR] control/rf-pwr',
      'swept-swr antenna tuner feature/antenna-tuner',
      'temperature-swr 169 TGEN BIAS menu/170',
    ]);
  });
});

describe.each(['micro-keyer-ii', 'micro-keyer-iii'])('links in the %s manual', (keyer) => {
  const own = Object.entries(build.sections).filter(([id]) => id.startsWith(`${keyer}/`))
    .flatMap(([id, s]) => Object.entries(s).flatMap(([slot, list]) => list.map((span) => ({ ...span, id, slot }))));
  const text = (slug: string, slot: string) => {
    const section = LIBRARY.find((s) => s.id === `${keyer}/${slug}`)!;
    const [index, at] = slot.split(':') as [string, string];
    return slotsOf(section.blocks[Number(index)]!).find((s) => s.slot === at)!.text;
  };

  it('links “USB” only where it is the sideband, written beside LSB, and never the computer’s bus', () => {
    const usb = own.filter((s) => s.text === 'USB');
    expect(usb.length).toBeGreaterThan(0);
    for (const s of usb) expect(text(s.id.split('/')[1]!, s.slot)).toMatch(/USB(\/| or |, )LSB|LSB(\/| or |, )USB/);
  });

  it('links nothing of its own: no keyer, microHAM product name, other maker’s tuner or keyer in general', () => {
    const found = [...new Set(own.filter((s) => !s.href).map((s) => `${s.text} ${s.to}`))].sort();
    const shared = [
      'AM mode/am', 'CW mode/cw', 'FH-2 accessory/fh-2', 'FM mode/fm', 'LSB mode/ssb', 'PKT mode/packet', 'PSK mode/psk', 'QSK feature/break-in',
      'RTTY mode/rtty', 'SSB mode/ssb', 'USB mode/ssb', 'VOX feature/vox', 'transverter feature/transverter',
    ];
    const more = keyer === 'micro-keyer-ii' ? ['speech processor feature/speech-processor'] : [];
    expect(found).toEqual([...shared, ...more].sort());
  });
});

describe('the VL-1000 amplifier’s publications', () => {
  const own = Object.entries(build.sections)
    .filter(([id]) => /^(vl-1000|vp-1000|vl-1000-supplement)\//.test(id))
    .flatMap(([id, links]) => Object.values(links).flat().filter((s) => !s.href).map((s) => ({ id, ...s })));

  it('link only the operating modes, and the one mention of the transceiver’s antenna tuner', () => {
    expect([...new Set(own.filter((s) => !s.to.startsWith('mode/')).map((s) => `${s.id} ${s.text} ${s.to}`))])
      .toEqual(['vl-1000/band-changes antenna tuner feature/antenna-tuner']);
  });
});
