// Step 1: per page, the text layer and a 150 dpi render, into work/pages/. Usage: node src/extract.ts [slug…]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SECTIONS, printedPages } from './sections.ts';
import { WORK, pageText, pdfPage, renderPage } from './pdf.ts';

const only = process.argv.slice(2);
const dir = join(WORK, 'pages');
mkdirSync(dir, { recursive: true });
for (const s of SECTIONS.filter((s) => only.length === 0 || only.includes(s.slug))) {
  for (const printed of printedPages(s)) {
    const base = join(dir, `p${String(printed).padStart(3, '0')}`);
    writeFileSync(`${base}.txt`, pageText(pdfPage(printed)));
    renderPage(pdfPage(printed), base, 150);
    console.log(`${s.slug}: printed p.${printed} → ${base}.{txt,png}`);
  }
}
