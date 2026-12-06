// Step 3: cut each section's figures out of the PDF at 200 dpi, using the boxes in its `figures` map.
// Usage: node src/crop.ts [publication] [slug…]
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { contentDir, loadSection, sectionSlugs } from './content.ts';
import { select } from './publications.ts';

const DPI = 200;
const px = (pt: number) => Math.round((pt * DPI) / 72);
for (const { pub, pdf, slugs } of select(process.argv.slice(2))) {
  for (const slug of slugs.length ? slugs : sectionSlugs(pub.id)) {
    const s = loadSection(pub.id, slug);
    for (const [src, { page, box: [x0, y0, x1, y1] }] of Object.entries(s.figures)) {
      const out = join(contentDir(pub.id), src).replace(/\.png$/, '');
      mkdirSync(dirname(out), { recursive: true });
      pdf.renderPage(page, out, DPI, { x: px(x0), y: px(y0), w: px(x1 - x0), h: px(y1 - y0) });
      console.log(`${pub.id}/${slug}: ${src} (p.${page})`);
    }
  }
}
