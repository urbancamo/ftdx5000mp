// Every converted section must keep the project's rules: attribution, provenance and figures that exist.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ManualSection } from './types.ts';

const CONTENT = fileURLToPath(new URL('../content/', import.meta.url));
const sections: [string, ManualSection][] = readdirSync(CONTENT)
  .filter((f) => f.endsWith('.json'))
  .map((f) => [f, JSON.parse(readFileSync(join(CONTENT, f), 'utf8')) as ManualSection]);

describe.each(sections)('%s', (file, s) => {
  it('is an attributed, official manual document whose id matches its file', () => {
    expect(s.id).toBe(`manual/${file.replace(/\.json$/, '')}`);
    expect(s).toMatchObject({ source: 'manual', authority: 'official' });
    expect(s.attribution.author.name).toBe('Yaesu Musen Co., Ltd.');
    expect(s.attribution.url).toBe(`/manual/${file.replace(/\.json$/, '')}`);
    expect(s.attribution.title).toMatch(/^FTDX5000 Operating Manual — /);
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
      expect(existsSync(join(CONTENT, b.src)), b.src).toBe(true);
      expect(b.alt.length).toBeGreaterThan(20);
    }
    const used = new Set(s.blocks.flatMap((b) => (b.type === 'figure' ? [b.src] : [])));
    expect(Object.keys(s.figures).filter((k) => !used.has(k))).toEqual([]);
  });

  it('uses only the allowed inline markup (no HTML)', () => {
    expect(JSON.stringify(s.blocks)).not.toMatch(/<[a-z/][^>]*>/i);
  });
});
