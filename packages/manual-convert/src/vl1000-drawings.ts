// The VL-1000 Technical Supplement's drawings as sections (sections.ts, VLSM_DRAWINGS), and the parts-layout record the
// part pages read. Usage: node src/vl1000-drawings.ts → content/vl-1000-supplement/{exploded-view*,block-connection-
// diagrams,circuit-*,layout-*,parts-list-*}.json, their figures and layouts/layouts.json (never over a reviewed
// section). Needs ImageMagick as well as poppler.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Block } from '@ftdx5000/corpus';
import { publicationById } from '@ftdx5000/library/publications';
import type { Layout, Side } from '../../library/src/parts.ts';
import type { FigureSource } from '../../library/src/types.ts';
import { contentDir } from './content.ts';
import { inkBox, type Raster } from './diagrams.ts';
import { renderFigure } from './figure.ts';
import { ASSETS, openPdf, type Word } from './pdf.ts';
import { VLSM_DRAWINGS, type DrawingPage } from './sections.ts';

const PDF = 'vl1000_vp1000sm.pdf';
const ID = 'vl-1000-supplement';

/** One page in grey at 72 dpi, so that a pixel is a point. */
function raster(page: number): Raster {
  const pgm = execFileSync('pdftoppm', ['-f', String(page), '-l', String(page), '-r', '72', '-gray', `${ASSETS}${PDF}`], { maxBuffer: 1 << 26 });
  const header = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(pgm.subarray(0, 40).toString('latin1'))!;
  return { width: Number(header[1]), height: Number(header[2]), px: pgm.subarray(header[0].length) };
}

const footerAreas = (top: number, { width, height }: Raster) => [
  { x0: 0, x1: width, y0: top - 2, y1: height },
  { x0: 0, x1: 75, y0: top - 14, y1: height },
  { x0: width - 75, x1: width, y0: top - 14, y1: height },
];

/** The drawing without the page's titles (which become headings) and running footer, and the rules drawn beside them. */
function cropOf(words: Word[], { title, sub, page }: DrawingPage): Pick<FigureSource, 'box' | 'blank'> {
  const sheet = raster(page);
  const printed = new Set(`${title} ${sub ?? ''}`.split(' '));
  const headings = words.filter((w) => w.y0 < 100 && printed.has(w.text));
  const footer = words.filter((w) => w.y0 > sheet.height - 32);
  const across = (y0: number, y1: number) => ({ x0: 0, x1: sheet.width, y0, y1 });
  // The title's line and the footer's run the width of the page, with a rule beside the words.
  const large = headings.filter((w) => w.y1 - w.y0 >= 18);
  const rules = [
    ...(large.length ? [across(0, Math.max(...large.map((w) => w.y1)))] : []),
    // The page number, at one end of the footer, is drawn rather than lettered and stands a little taller.
    ...(footer.length ? footerAreas(Math.min(...footer.map((w) => w.y0)), sheet) : []),
  ];
  const box = inkBox(sheet, [...headings, ...rules], 6);
  // A sub-heading beside the top of a drawing falls inside its box: painted out.
  const blank = headings.filter((w) => w.y1 > box[1] && w.y0 < box[3] && w.x1 > box[0] && w.x0 < box[2])
    .map((w): [number, number, number, number] => [w.x0 - 2, w.y0 - 2, w.x1 + 2, w.y1 + 2]);
  return blank.length ? { box, blank } : { box };
}

const slugOf = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** "(Lot. 4~)" → 4; a board's first drawings apply from lot 1. */
const firstLot = (title: string) => Number(/\(Lot\. (\d+)~\)/.exec(title)?.[1] ?? 1);

if (import.meta.url === `file://${process.argv[1]}`) {
  const pub = publicationById(ID)!;
  const pdf = openPdf({ pdf: PDF, printedOffset: 0 });
  const dir = contentDir(ID);
  mkdirSync(join(dir, 'figures'), { recursive: true });
  mkdirSync(join(dir, 'layouts'), { recursive: true });
  const layouts: Layout[] = [];
  // A page shared by a circuit diagram and a layout is one picture, made as the circuit diagram's.
  const made = new Map<string, FigureSource>();
  for (const s of VLSM_DRAWINGS) {
    const file = join(dir, `${s.slug}.json`);
    const reviewed = existsSync(file) && (JSON.parse(readFileSync(file, 'utf8')) as { reviewed: boolean }).reviewed;
    const blocks: Block[] = [];
    const figures: Record<string, FigureSource> = {};
    const ids = new Map<string, number>();
    const heading = (level: 2 | 3, text: string, page: number, transcribed: boolean) => {
      const base = slugOf(text), n = (ids.get(base) ?? 0) + 1;
      ids.set(base, n);
      blocks.push({ type: 'heading', level, id: n > 1 ? `${base}-${n}` : base, text, page, ...(transcribed ? { transcribed } : {}) });
    };
    let group = '';
    for (const at of s.pages) {
      const { page, title, sub, kind } = at;
      const words = pdf.pageWords(page);
      // A scanned page has no words to check its titles against.
      const scanned = words.length === 0;
      if (title !== group) heading(2, group = title, page, scanned);
      // A board's second side prints the unit's title only, so it gets no sub-heading.
      if (sub && (scanned || words.some((w) => w.text === sub.split(' ')[0]))) heading(3, sub, page, scanned);
      const src = `figures/drawing-p${String(page).padStart(3, '0')}.png`;
      const shared = made.get(src);
      const crop = at.box ? { box: at.box } : cropOf(words, at);
      // Layouts print their copper in colour and are looked at whole; everything else is black on white.
      figures[src] = shared ?? { page, ...crop, ...(kind === 'layout' ? { dpi: 220 } : kind === 'list' ? { dpi: 200, gray: true } : { dpi: 300, gray: true }) };
      if (!shared) {
        made.set(src, figures[src]!);
        if (!reviewed) {
          const out = join(dir, src);
          renderFigure(pdf, figures[src]!, out.replace(/\.png$/, ''));
          if (kind === 'layout') execFileSync('magick', [out, '-colors', '32', `PNG8:${out}`]);
        }
      }
      blocks.push({ type: 'figure', src, alt: `VL-1000 Technical Supplement drawing: ${[title, sub].filter(Boolean).join(', ')}`, page });
      if (kind === 'layout') {
        const unit = `vl-1000-${s.slug.slice('layout-'.length)}`;
        const sides: Side[] = [];
        layouts.push({ unit, page, sides, lots: [firstLot(title), null], image: src });
      }
    }
    if (reviewed) {
      console.log(`${s.slug}: reviewed, left alone`);
      continue;
    }
    writeFileSync(file, `${JSON.stringify({
      id: `${ID}/${s.slug}`, source: 'manual', authority: 'official', collection: ID,
      attribution: {
        author: pub.publisher,
        url: `/library/${ID}/${s.slug}`,
        title: `${pub.shortTitle} — ${s.title}`,
        container: { title: `${pub.title} (${pub.edition})`, url: `/library/${ID}` },
      },
      path: s.path, pages: s.pages.map((p) => p.page), reviewed: false, figures, blocks,
    }, null, 2)}\n`);
    console.log(`${s.slug}: ${s.pages.length} drawings`);
  }
  // A drawing applies until the next lots' drawings replace it.
  for (const l of layouts) {
    const next = layouts.filter((o) => o.unit === l.unit && o.lots[0] > l.lots[0]).map((o) => o.lots[0]);
    if (next.length) l.lots = [l.lots[0], Math.min(...next) - 1];
  }
  writeFileSync(join(dir, 'layouts', 'layouts.json'), `[\n${layouts.map((l) => JSON.stringify(l)).join(',\n')}\n]\n`);
}
