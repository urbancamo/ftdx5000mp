// Step 1: per page, the text layer and a 150 dpi render, into work/<publication>/pages/.
// Usage: node src/extract.ts [publication] [slug…]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { printedPages } from './sections.ts';
import { WORK } from './pdf.ts';
import { select } from './publications.ts';

for (const { pub, pdf, slugs } of select(process.argv.slice(2))) {
  const dir = join(WORK, pub.id, 'pages');
  mkdirSync(dir, { recursive: true });
  for (const s of pub.sections.filter((s) => slugs.length === 0 || slugs.includes(s.slug))) {
    for (const printed of printedPages(s)) {
      const base = join(dir, `p${String(printed).padStart(3, '0')}`);
      writeFileSync(`${base}.txt`, pdf.pageText(printed));
      pdf.renderPage(printed, base, 150);
      console.log(`${pub.id}/${s.slug}: printed p.${printed} → ${base}.{txt,png}`);
    }
  }
}
