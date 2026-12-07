// Every converted section must keep the project's rules: attribution, provenance and figures that exist.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { citationTitle, PUBLICATIONS } from './publications.ts';
import type { ManualSection } from './types.ts';

const CONTENT = fileURLToPath(new URL('../content/', import.meta.url));
const sections: [string, ManualSection][] = PUBLICATIONS.flatMap((p) =>
  existsSync(join(CONTENT, p.id))
    ? readdirSync(join(CONTENT, p.id))
        .filter((f) => f.endsWith('.json'))
        .map((f): [string, ManualSection] => [`${p.id}/${f}`, JSON.parse(readFileSync(join(CONTENT, p.id, f), 'utf8')) as ManualSection])
    : [],
);

it('has a content folder for every publication, and no folder without one', () => {
  expect(readdirSync(CONTENT).sort()).toEqual(PUBLICATIONS.map((p) => p.id).sort());
});

describe.each(sections)('%s', (file, s) => {
  const [pubId, name] = file.split('/') as [string, string];
  const pub = PUBLICATIONS.find((p) => p.id === pubId)!;
  const slug = name.replace(/\.json$/, '');

  it('is an attributed, official document of its publication, whose id matches its file', () => {
    expect(s.id).toBe(`${pub.id}/${slug}`);
    expect(s).toMatchObject({ source: 'manual', authority: 'official', collection: pub.id });
    expect(s.attribution.author).toEqual(pub.publisher);
    expect(s.attribution.url).toBe(`/library/${pub.id}/${slug}`);
    expect(s.attribution.title.startsWith(`${pub.shortTitle} — `)).toBe(true);
    expect(s.attribution.container).toEqual({ title: citationTitle(pub), url: `/library/${pub.id}` });
  });

  it('gives every block a printed page from the section', () => {
    for (const b of s.blocks) expect(s.pages).toContain(b.page);
  });

  it('has headings of level 2, 3 or 4 with kebab-case ids', () => {
    for (const b of s.blocks) {
      if (b.type !== 'heading') continue;
      expect([2, 3, 4], b.id).toContain(b.level);
      expect(b.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it('has unique heading ids', () => {
    const ids = s.blocks.flatMap((b) => (b.type === 'heading' ? [b.id] : []));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has a crop box and an image for every figure, with alt text', () => {
    for (const b of s.blocks) {
      if (b.type !== 'figure') continue;
      expect(s.figures[b.src], b.src).toBeDefined();
      expect(existsSync(join(CONTENT, pub.id, b.src)), b.src).toBe(true);
      expect(b.alt.length).toBeGreaterThan(20);
    }
    const used = new Set(s.blocks.flatMap((b) => (b.type === 'figure' ? [b.src] : [])));
    expect(Object.keys(s.figures).filter((k) => !used.has(k))).toEqual([]);
  });

  it('uses only the allowed inline markup (no HTML)', () => {
    expect(JSON.stringify(s.blocks)).not.toMatch(/<[a-z/][^>]*>/i);
  });
});

describe('page anchors', () => {
  it('uses no heading id that a page anchor would take', () => {
    expect(sections.flatMap(([, s]) => s.blocks).filter((b) => b.type === 'heading' && /^page-\d+$/.test(b.id))).toEqual([]);
  });
});

describe('figure sizes', () => {
  it('are the crop box at the dpi each says (200 if not), which the site relies on to reserve their space', () => {
    const wrong = sections.flatMap(([, s]) => s.blocks.flatMap((b) => {
      if (b.type !== 'figure') return [];
      const { box: [x0, y0, x1, y1], dpi = 200 } = s.figures[b.src]!;
      const px = (points: number) => Math.round((points * dpi) / 72);
      const png = readFileSync(join(CONTENT, s.collection, b.src));
      const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
      return w === px(x1 - x0) && h === px(y1 - y0) ? [] : [`${s.collection}/${b.src}: ${w}×${h}`];
    }));
    expect(wrong).toEqual([]);
  });
});
