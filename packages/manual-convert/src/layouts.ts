// The Technical Supplement's parts-layout drawings: each page as an image, and where its printed grid lies, read from
// the green grid lines in the page's vector data. Usage: node src/layouts.ts → content/technical-supplement/
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Grid, Layout, Side } from '../../library/src/parts.ts';
import { contentDir } from './content.ts';
import { ASSETS } from './pdf.ts';

const PDF = `${ASSETS}yaesu_ftdx5000_sm.pdf`;

/** Grid size as the drawing is labelled. `skip`: columns left of the first drawn line. */
interface Labels {
  cols: number; rows: number; skip?: number;
  /**
   * The list counts from the opposite corner to the printed letters: column A is `from[0]` printed squares right of the
   * grid's origin and row 1 `from[1]` squares below it. Fitted to the labels (see verify-grid.ts).
   */
  from?: [number, number];
}
type Spec = [unit: string, page: number, sides: string, lots?: [number, number | null], grid?: Labels];

const TRX: Labels = { cols: 10, rows: 6, skip: 1 };
// Read from each page's printed labels. VRF (VFO-B) and TUNER print grids that disagree with their parts lists' squares
// (the lists run past the drawn grid), so they are left without one rather than point at the wrong place.
const SPECS: Spec[] = [
  ['trx', 47, 'A', [1, 3], TRX], ['trx', 48, 'B', [1, 3]], ['trx', 51, 'A', [4, 7], TRX], ['trx', 52, 'B', [4, 7]], ['trx', 55, 'A', [8, null], TRX], ['trx', 56, 'B', [8, null]],
  ['vrf', 86, 'AB'], ['bpf', 93, 'A'], ['bpf', 94, 'B'], ['scp', 100, 'AB'],
  ...([[109, 110, [1, 3]], [113, 114, [4, 7]], [117, 118, [8, null]]] as const).flatMap(([a, b, lots]): Spec[] =>
    [['rx-1', a, 'A', [...lots], { cols: 10, rows: 4 }], ['rx-1', b, 'B', [...lots]]]),
  ['local', 135, 'A', undefined, { cols: 9, rows: 6, from: [8.5, 5.7] }], ['local', 136, 'B', undefined, { cols: 9, rows: 6, from: [8.2, 5.7] }],
  ['cntl', 151, 'A', [1, 7], { cols: 10, rows: 4 }], ['cntl', 152, 'B', [1, 7]], ['cntl', 155, 'A', [8, null], { cols: 10, rows: 4 }], ['cntl', 156, 'B', [8, null]],
  ['pa-b', 169, 'A', undefined, { cols: 15, rows: 9 }], ['pa-b', 170, 'B', undefined, { cols: 15, rows: 9 }],
  ['tuner', 179, 'A', [1, 20]], ['tuner', 180, 'B', [1, 20]], ['tuner', 183, 'A', [21, null]], ['tuner', 184, 'B', [21, null]],
  ['tuner-c', 189, 'A', undefined, { cols: 6, rows: 4 }], ['tuner-c', 190, 'B'],
  ['ant', 195, 'A', [1, 20], { cols: 7, rows: 4 }], ['ant', 196, 'B', [1, 20], { cols: 7, rows: 4 }], ['ant', 199, 'A', [21, null], { cols: 7, rows: 4 }], ['ant', 200, 'B', [21, null], { cols: 7, rows: 4 }],
  ['vrf-a', 206, 'AB', undefined, { cols: 5, rows: 5 }],
  ['dsp', 213, 'A', [1, 4], { cols: 9, rows: 3 }], ['dsp', 214, 'B', [1, 4], { cols: 9, rows: 3 }], ['dsp', 217, 'A', [5, null], { cols: 9, rows: 3 }], ['dsp', 218, 'B', [5, null], { cols: 9, rows: 3 }],
  ['vr-a', 228, 'AB'], ['vr-b', 232, 'AB'], ['enc', 236, 'AB'], ['back-light', 238, 'AB'],
  ['sw-a', 241, 'A'], ['sw-a', 242, 'B'], ['sw-b', 247, 'A'], ['sw-b', 248, 'B'], ['sw-c', 253, 'A'], ['sw-c', 254, 'B'], ['sw-d', 260, 'AB'],
  ['jack', 264, 'AB'], ['mic', 266, 'AB'], ['uel', 268, 'AB'],
  ['link', 273, 'A', [1, 1]], ['link', 274, 'B', [1, 1]], ['link', 277, 'A', [2, null]], ['link', 278, 'B', [2, null]],
];

/** The page's size and its green grid lines (points). */
function gridLines(page: number, dir: string) {
  const file = join(dir, 'page.svg');
  execFileSync('pdftocairo', ['-svg', '-f', String(page), '-l', String(page), PDF, file]);
  const svg = readFileSync(file, 'utf8');
  const [, width, height] = /<svg [^>]*viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg)!.map(Number) as [number, number, number];
  const vertical: number[] = [], horizontal: number[] = [];
  let right = 0;
  for (const m of svg.matchAll(/<path [^>]*stroke="rgb\(([\d.]+)%,\s*([\d.]+)%,\s*[\d.]+%\)"[^>]*?d="([^"]*)"(?: transform="matrix\(([^)]*)\)")?/g)) {
    if (!(Number(m[1]) < 20 && Number(m[2]) > 50)) continue;
    const [a, b, c, d, e, f] = (m[4]?.split(',').map(Number) ?? [1, 0, 0, 1, 0, 0]) as [number, number, number, number, number, number];
    const at = (x: number, y: number) => [a * x + c * y + e, b * x + d * y + f] as const;
    for (const s of m[3]!.matchAll(/M\s*(-?[\d.]+) (-?[\d.]+) L\s*(-?[\d.]+) (-?[\d.]+)/g)) {
      const [x0, y0] = at(Number(s[1]), Number(s[2])), [x1, y1] = at(Number(s[3]), Number(s[4]));
      if (Math.abs(x0 - x1) < 1 && Math.abs(y0 - y1) > 40) vertical.push(x0);
      else if (Math.abs(y0 - y1) < 1 && Math.abs(x0 - x1) > 40) { horizontal.push(y0); right = Math.max(right, x0, x1); }
    }
  }
  return { width, height, vertical: vertical.sort((x, y) => x - y), horizontal: horizontal.sort((x, y) => x - y), right };
}

/** The squares are evenly spaced; a line missing from the drawing does not matter. */
const pitch = (at: number[]) => at.slice(1).map((v, i) => v - at[i]!).sort((a, b) => a - b)[Math.floor((at.length - 1) / 2)]!;

function gridOf(page: number, labels: Labels, dir: string): Grid {
  const g = gridLines(page, dir);
  if (g.vertical.length < 3 || g.horizontal.length < 3) throw new Error(`p.${page}: grid lines not found`);
  const w = pitch(g.vertical), h = pitch(g.horizontal);
  const round = (n: number) => Math.round(n * 1e5) / 1e5;
  const x = g.vertical[0]! - (labels.skip ?? 0) * w, y = g.horizontal[0]!;
  const turned = labels.from;
  return {
    cols: labels.cols, rows: labels.rows,
    x: round((turned ? x + turned[0] * w : x) / g.width), w: round((turned ? -w : w) / g.width),
    y: round((turned ? y + turned[1] * h : y) / g.height), h: round((turned ? -h : h) / g.height),
    right: round(g.right / g.width),
    ...(turned ? { inferred: true } : {}),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = contentDir('technical-supplement');
  mkdirSync(join(out, 'layouts'), { recursive: true });
  const dir = mkdtempSync(join(tmpdir(), 'layouts-'));
  const layouts: Layout[] = SPECS.map(([unit, page, sides, lots, labels]) => {
    const image = `layouts/p${String(page).padStart(3, '0')}.png`;
    const png = join(dir, 'page');
    execFileSync('pdftoppm', ['-f', String(page), '-l', String(page), '-r', '220', '-png', '-singlefile', PDF, png]);
    // The drawings are a few flat colours: an 8-bit palette keeps them sharp at a third of the size.
    execFileSync('magick', [`${png}.png`, '-colors', '32', `PNG8:${join(out, image)}`]);
    console.log(`${unit} p.${page}${labels ? ' (grid)' : ''}`);
    return { unit, page, sides: [...sides] as Side[], lots: lots ?? [1, null], image, ...(labels ? { grid: gridOf(page, labels, dir) } : {}) };
  });
  rmSync(dir, { recursive: true, force: true });
  writeFileSync(join(out, 'layouts', 'layouts.json'), `[\n${layouts.map((l) => JSON.stringify(l)).join(',\n')}\n]\n`);
  console.log(`${layouts.length} drawings, ${layouts.filter((l) => l.grid).length} with a grid`);
}
