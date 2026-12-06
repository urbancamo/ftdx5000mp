// Step 3: cut each section's figures out of the PDF at 200 dpi, using the boxes in its `figures` map.
// Usage: node src/crop.ts [slug…]
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CONTENT, pdfPage, renderPage } from './pdf.ts';
import { loadSection, sectionSlugs } from './content.ts';

const DPI = 200;
const px = (pt: number) => Math.round((pt * DPI) / 72);
const only = process.argv.slice(2);
for (const slug of only.length ? only : sectionSlugs()) {
  const s = loadSection(slug);
  for (const [src, { page, box: [x0, y0, x1, y1] }] of Object.entries(s.figures)) {
    const out = join(CONTENT, src).replace(/\.png$/, '');
    mkdirSync(dirname(out), { recursive: true });
    renderPage(pdfPage(page), out, DPI, { x: px(x0), y: px(y0), w: px(x1 - x0), h: px(y1 - y0) });
    console.log(`${slug}: ${src} (p.${page})`);
  }
}
