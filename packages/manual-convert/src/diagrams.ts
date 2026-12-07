// The Technical Supplement's drawings as sections: the exploded views, the block and connection diagrams, and every
// unit's circuit diagram and parts layout. Each page becomes a picture under the title it prints.
// Usage: node src/diagrams.ts → content/technical-supplement/{exploded-view,block-connection-diagrams,circuit-*,layout-*}.json
// and their figures (never over a reviewed section). Parts layouts show the images layouts.ts makes (and DVS the
// picture of its circuit page). Needs ImageMagick as well as poppler.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Block } from '@ftdx5000/corpus';
import type { FigureSource } from '../../library/src/types.ts';
import { contentDir } from './content.ts';
import { renderFigure } from './figure.ts';
import { ASSETS, openPdf, type Word } from './pdf.ts';
import { DIAGRAM_PAGES, LAYOUT_PAGES, TS_SECTIONS } from './sections.ts';

type Area = Pick<Word, 'x0' | 'y0' | 'x1' | 'y1'>;
export interface Raster { width: number; height: number; px: Uint8Array }

/** The words of the page's titles: large type at the top. */
const isTitle = (w: Word) => w.y0 < 100 && w.y1 - w.y0 >= 13 && /[A-Za-z0-9~()&]/.test(w.text);

/** The titles a drawing page prints, one string a line. */
export function pageTitles(words: Word[]): string[] {
  const lines: Word[][] = [];
  for (const w of words.filter(isTitle).sort((a, b) => a.y0 - b.y0)) {
    const line = lines.at(-1);
    if (line && w.y0 - line[0]!.y0 < 6) line.push(w);
    else lines.push([w]);
  }
  return lines.map((l) => l.sort((a, b) => a.x0 - b.x0).map((w) => w.text).join(' '));
}

/** How far a title's or footer's ink runs past the box the PDF gives its words. */
const SPILL = 4;

/** The box of everything drawn outside `leaveOut`, with a margin, as [x0, y0, x1, y1]. */
export function inkBox({ width, height, px }: Raster, leaveOut: Area[], margin: number): [number, number, number, number] {
  let x0 = width, y0 = height, x1 = 0, y1 = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (px[y * width + x]! > 235 || leaveOut.some((a) => x >= a.x0 - SPILL && x < a.x1 + SPILL && y >= a.y0 - SPILL && y < a.y1 + SPILL)) continue;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);
    }
  }
  if (x1 <= x0) throw new Error('blank page');
  // The margin stops short of anything left out that lies wholly above or below the drawing.
  const above = leaveOut.filter((a) => a.y1 <= y0).map((a) => Math.ceil(a.y1) + 1);
  const below = leaveOut.filter((a) => a.y0 >= y1).map((a) => Math.floor(a.y0) - 1);
  return [Math.max(0, x0 - margin), Math.max(0, y0 - margin, ...above.map((a) => Math.min(a, y0))),
    Math.min(width, x1 + margin), Math.min(height, y1 + margin, ...below.map((b) => Math.max(b, y1)))];
}

/** One page in grey at 72 dpi, so that a pixel is a point. */
function raster(page: number): Raster {
  const pgm = execFileSync('pdftoppm', ['-f', String(page), '-l', String(page), '-r', '72', '-gray', `${ASSETS}yaesu_ftdx5000_sm.pdf`], { maxBuffer: 1 << 26 });
  const header = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(pgm.subarray(0, 40).toString('latin1'))!;
  return { width: Number(header[1]), height: Number(header[2]), px: pgm.subarray(header[0].length) };
}

/** The resolution layouts.ts renders at. */
const LAYOUT_DPI = 220;

const slugOf = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

if (import.meta.url === `file://${process.argv[1]}`) {
  const pdf = openPdf({ pdf: 'yaesu_ftdx5000_sm.pdf', printedOffset: 0 });
  const dir = contentDir('technical-supplement');
  mkdirSync(join(dir, 'figures'), { recursive: true });
  // Layouts last: the DVS one shows the picture made for its circuit diagram.
  const wanted = [...Object.entries(DIAGRAM_PAGES), ...Object.entries(LAYOUT_PAGES).map(([unit, p]) => [`layout-${unit}`, p] as const)];
  for (const [slug, pages] of wanted) {
    const s = TS_SECTIONS.find((x) => x.slug === slug)!;
    const file = join(dir, `${slug}.json`);
    if (existsSync(file) && (JSON.parse(readFileSync(file, 'utf8')) as { reviewed: boolean }).reviewed) {
      console.log(`${slug}: reviewed, left alone`);
      continue;
    }
    // The exploded views print their colours; everything else is black on white, and finely lettered.
    const colour = slug === 'exploded-view';
    const blocks: Block[] = [];
    const figures: Record<string, FigureSource> = {};
    const ids = new Map<string, number>();
    const heading = (level: 2 | 3, text: string, page: number) => {
      const base = slugOf(text), n = (ids.get(base) ?? 0) + 1;
      ids.set(base, n);
      blocks.push({ type: 'heading', level, id: n > 1 ? `${base}-${n}` : base, text, page });
    };
    let group = '';
    for (const page of pages) {
      const words = pdf.pageWords(page);
      const [first, ...rest] = pageTitles(words);
      if (!first) throw new Error(`p.${page}: no title`);
      if (first !== group) heading(2, group = first, page);
      const layout = slug.startsWith('layout-');
      const shared = layout && DIAGRAM_PAGES[`circuit-${slug.slice('layout-'.length)}`]?.includes(page);
      // A shared page's titles name the circuit diagram; its layout is lettered "Parts Layout" further down.
      const sub = shared ? 'Parts Layout' : rest.join(' ');
      if (sub) heading(3, sub, page);
      const number = String(page).padStart(3, '0');
      let src = `figures/drawing-p${number}.png`;
      if (layout && !shared) {
        // The whole page, as layouts.ts renders it for the part pages.
        src = `layouts/p${number}.png`;
        const png = readFileSync(join(dir, src));
        figures[src] = { page, box: [0, 0, (png.readUInt32BE(16) * 72) / LAYOUT_DPI, (png.readUInt32BE(20) * 72) / LAYOUT_DPI], dpi: LAYOUT_DPI };
      } else {
        const sheet = raster(page);
        const footer = words.filter((w) => w.y0 > sheet.height - 55);
        figures[src] = { page, box: inkBox(sheet, [...words.filter(isTitle), ...footer], 6), ...(colour ? {} : { dpi: 300, gray: true }) };
        if (!shared) renderFigure(pdf, figures[src]!, join(dir, src).replace(/\.png$/, ''));
      }
      blocks.push({ type: 'figure', src, alt: `Technical Supplement drawing: ${[first, sub].filter(Boolean).join(', ')}`, page });
    }
    writeFileSync(file, `${JSON.stringify({
      id: `technical-supplement/${slug}`, source: 'manual', authority: 'official', collection: 'technical-supplement',
      attribution: {
        author: { name: 'Vertex Standard Co., Ltd.', url: 'https://www.yaesu.com' },
        url: `/library/technical-supplement/${slug}`,
        title: `FTDX5000 Technical Supplement — ${s.title}`,
        container: { title: 'FTDX5000 Series Technical Supplement (EH036H90C)', url: '/library/technical-supplement' },
      },
      path: s.path, pages, reviewed: false, figures, blocks,
    }, null, 2)}\n`);
    console.log(`${slug}: ${pages.length} drawings`);
  }
}
