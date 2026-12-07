// The whole of the Technical Supplement is on the site: every page is a section, a parts list or a parts layout, or has
// nothing on it.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ManualSection } from './types.ts';

const SUPPLEMENT = fileURLToPath(new URL('../content/technical-supplement/', import.meta.url));
const json = <T>(path: string): T => JSON.parse(readFileSync(join(SUPPLEMENT, path), 'utf8')) as T;
const sections = readdirSync(SUPPLEMENT).filter((f) => f.endsWith('.json')).map((f) => json<ManualSection>(f));

/** Pages with only a running title (mostly headed "Note"), and the back cover. */
const NOTHING_ON_THEM = [4, 84, 90, 92, 98, 104, 108, 112, 116, 134, 150, 154, 168, 178, 182, 188, 194, 198, 204, 210,
  230, 234, 240, 244, 246, 250, 252, 262, 270, 272, 276, 280, 281, 282];

const DIAGRAMS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 45, 46, 49, 50, 53, 54, 85, 91, 99, 105, 107, 111, 115, 133,
  149, 153, 167, 177, 181, 187, 193, 197, 205, 211, 212, 215, 216, 227, 231, 235, 237, 239, 245, 251, 259, 263, 265, 267,
  271, 275];

it('has every page of the supplement', () => {
  const have = new Set([
    ...sections.flatMap((s) => s.pages),
    ...readdirSync(join(SUPPLEMENT, 'parts')).flatMap((f) => json<{ pages: number[] }>(`parts/${f}`).pages),
    ...json<{ page: number }[]>('layouts/layouts.json').map((l) => l.page),
    ...NOTHING_ON_THEM,
  ]);
  expect(Array.from({ length: 282 }, (_, i) => i + 1).filter((p) => !have.has(p))).toEqual([]);
});

it('shows each diagram page as a drawing under the heading the page prints', () => {
  const drawn = sections.flatMap((s) => s.blocks.flatMap((b, i) =>
    b.type === 'figure' && DIAGRAMS.includes(b.page!) && s.blocks[i - 1]?.type === 'heading' ? [b.page!] : []));
  // Once each: the DVS page is shown by both its circuit diagram and its parts layout.
  expect([...new Set(drawn)].sort((a, b) => a - b)).toEqual(DIAGRAMS);
});

it('lists a parts layout for every unit with a circuit diagram, showing every layout drawing', () => {
  const unitsIn = (group: string, prefix: string) => sections.filter((s) => s.path[0] === group)
    .map((s) => s.id.replace(`technical-supplement/${prefix}-`, '')).sort();
  expect(unitsIn('Parts Layouts', 'layout')).toEqual(unitsIn('Circuit Diagrams', 'circuit'));
  const shown = sections.filter((s) => s.path[0] === 'Parts Layouts')
    .flatMap((s) => s.blocks.flatMap((b) => (b.type === 'figure' ? [b.src] : [])));
  const layouts = json<{ image: string }[]>('layouts/layouts.json').map((l) => l.image);
  // The DVS unit's layout is printed on the same page as its circuit diagram.
  expect(shown.sort()).toEqual([...layouts, 'figures/drawing-p105.png'].sort());
});

it('lists the exploded view with the mechanical drawings', () => {
  expect(sections.find((s) => s.id === 'technical-supplement/exploded-view')?.path).toEqual(['Mechanical Drawings']);
});
