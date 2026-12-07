import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadRefEntries, loadSectionLinks } from './links.ts';

describe('the link record the site loads', () => {
  it('imports the record without import attributes', () => {
    const source = readFileSync(new URL('./links.generated.ts', import.meta.url), 'utf8');
    const loaders = source.match(/import\('\.\.\/links\/[^)]*\)/g) ?? [];
    expect(loaders.length).toBeGreaterThan(5);
    expect(loaders.filter((l) => l.includes('with'))).toEqual([]);
  });

  it('loads a section’s links and the entries, and nothing for a section without any', async () => {
    expect(Object.keys(await loadSectionLinks('operating-manual/menu-groups-5')).length).toBeGreaterThan(0);
    expect(await loadSectionLinks('station-monitor/installation')).toEqual({});
    expect((await loadRefEntries()).find((e) => e.key === 'menu/143')?.name).toBe('143 TUN DIAL STP');
  });
});
