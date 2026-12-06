// Parse the Menu Mode table (printed pp. 117–120) from the PDF's layout text, so its ~177 rows are read by machine
// rather than retyped. Columns are cut at the header's positions; a line with no item number continues the row above.
// Usage: node src/menu-table.ts <printed page> → JSON table block on stdout.
import { execFileSync } from 'node:child_process';
import { PDF, pdfPage } from './pdf.ts';

export interface MenuRow { no: string; group: string; fn: string; values: string; dflt: string }

/** The ※ reference mark arrives as a private-use glyph (U+F0F8), or not at all. */
const MARK = /\uf0f8/g;
const FOOTNOTE = /^\s*※?(\d):\s+(.*)$/;

export function parseMenuPage(layout: string): { rows: MenuRow[]; footnotes: string[] } {
  const lines = layout.split('\n');
  const head = lines.findIndex((l) => /NO\.\s+GROUP\s+MENU FUNCTION\s+AVAILABLE VALUES\s+DEFAULT SETTING/.test(l));
  if (head < 0) throw new Error('menu table header not found');
  const h = lines[head]!;
  const cut = ['GROUP', 'MENU FUNCTION', 'AVAILABLE VALUES', 'DEFAULT SETTING'].map((c) => h.indexOf(c));
  const rows: MenuRow[] = [];
  const footnotes: string[] = [];
  for (const raw of lines.slice(head + 1)) {
    const line = raw.replace(MARK, '※'); // same width, so the columns stay aligned
    if (!line.trim() || /OPERATING MANUAL|Page \d+/.test(line)) continue;
    const fn = FOOTNOTE.exec(line);
    if (fn) { footnotes.push(`${toSup(fn[1]!)} ${fn[2]!.trim()}`); continue; }
    const col = (i: number) => line.slice(i === 0 ? 0 : cut[i - 1]!, cut[i] ?? undefined).trim();
    const cells = [col(0), col(1), col(2), col(3), col(4)];
    if (/^\d{3}$/.test(cells[0]!)) {
      rows.push({ no: cells[0]!, group: cells[1]!, fn: markFootnote(cells[2]!), values: cells[3]!, dflt: cells[4]! });
    } else {
      const r = rows.at(-1);
      if (!r) throw new Error(`continuation before first row: ${line}`);
      // A wrapped list ("… /") continues on the same line; anything else is a new line in the cell.
      if (cells[3]) r.values = `${r.values}${r.values.endsWith('/') ? ' ' : '\n'}${cells[3]}`;
      if (cells[4]) r.dflt = `${r.dflt} ${cells[4]}`;
    }
  }
  return { rows, footnotes };
}

const SUP: Record<string, string> = { '1': '¹', '2': '²', '3': '³' };
const toSup = (d: string) => SUP[d] ?? d;
/** "COLOR※1" (reference mark, then the footnote number) becomes "COLOR¹". */
function markFootnote(fn: string): string {
  return fn.replace(/※(\d)$/, (_, d: string) => toSup(d));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const printed = Number(process.argv[2]);
  const layout = execFileSync('pdftotext', ['-f', String(pdfPage(printed)), '-l', String(pdfPage(printed)), '-layout', '-enc', 'UTF-8', PDF, '-'], { encoding: 'utf8' });
  const { rows, footnotes } = parseMenuPage(layout);
  console.log(JSON.stringify({
    type: 'table', page: printed, header: ['No.', 'Group', 'Menu Function', 'Available Values', 'Default Setting'],
    rows: rows.map((r) => [r.no, r.group, r.fn, r.values, r.dflt]),
    ...(footnotes.length ? { footnotes } : {}),
  }, null, 1));
}
