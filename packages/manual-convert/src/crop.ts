// Step 3: cut each section's figures out of the PDF (at 200 dpi unless it says otherwise), using its `figures` map.
// Usage: node src/crop.ts [publication] [slug…]
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { contentDir, loadSection, sectionSlugs } from './content.ts';
import { renderFigure } from './figure.ts';
import { select } from './publications.ts';

for (const { pub, pdf, slugs } of select(process.argv.slice(2))) {
  for (const slug of slugs.length ? slugs : sectionSlugs(pub.id)) {
    const s = loadSection(pub.id, slug);
    for (const [src, source] of Object.entries(s.figures)) {
      if (src.startsWith('layouts/')) continue; // layouts.ts makes these, in fewer colours
      const out = join(contentDir(pub.id), src).replace(/\.png$/, '');
      mkdirSync(dirname(out), { recursive: true });
      renderFigure(pdf, source, out);
      console.log(`${pub.id}/${slug}: ${src} (p.${source.page})`);
    }
  }
}
