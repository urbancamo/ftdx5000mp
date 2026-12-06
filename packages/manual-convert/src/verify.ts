// Step 4: check a converted section against the PDF's text layer, word by word.
//  - "invented": words in our text (headings, paragraphs, lists, notes, tables, captions) that the PDF pages do not have.
//    Should be empty: anything here is a transcription error or an addition.
//    Blocks marked `transcribed` (read from drawings, which have no text layer) are left out and listed for a human check.
//    `code` spans (display icons, drawn as pictures in the PDF) are left out of this check too.
//  - "missing": PDF words found nowhere in the section, not even in figure alt text. Usually labels inside drawings;
//    anything else is dropped content.
// Usage: node src/verify.ts [slug…]   Exit code 1 if any section has invented words.
import { blockText } from '@ftdx5000/corpus';
import { loadSection, sectionSlugs } from './content.ts';
import { pageLayoutText, pageText, pdfPage } from './pdf.ts';

/** Lower-case word tokens; hyphens and soft line-break hyphenation are dropped so "PL-259" and "PL259" agree. */
export function words(text: string): string[] {
  return text
    .replace(/[\u2460-\u2473]/g, ' ') // circled callout numbers: drawn as graphics, not in the text layer
    .replace(/[¹²³]/g, ' $&') // footnote marks: the PDF sets them apart (※1), so "COLOR¹" is "color 1"
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‐-―−-]/g, '')
    .replace(/[’‘]/g, "'")
    .split(/[^a-z0-9µμ'±~°]+/)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter(Boolean);
}

/** A page's text without the running header (first line, in capitals) and footer ("Page n", "FTDX5000 OPERATING MANUAL"). */
export function bodyText(raw: string, repeated: string[] = []): string {
  const lines = raw.split('\n');
  const first = lines.findIndex((l) => l.trim());
  if (first >= 0 && /^[A-Z0-9 &/().,-]+$/.test(lines[first]!.trim())) lines.splice(first, 1);
  // A subsection heading from an earlier page, repeated at the top of this one as a running header.
  const next = lines.findIndex((l) => l.trim());
  if (next >= 0 && repeated.some((h) => h.toUpperCase() === lines[next]!.trim().toUpperCase())) lines.splice(next, 1);
  return lines
    .filter((l) => !/^\s*Page \d+\s*$/.test(l) && !/^\s*FTDX5000 OPERATING MANUAL\s*$/.test(l))
    .map((l) => l.replace(/^\s*\d+\.\s+/, '')) // procedure step numbers: our ordered lists number themselves
    .join('\n');
}

function bag(ws: string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const w of ws) m.set(w, (m.get(w) ?? 0) + 1);
  return m;
}

/** Words of `a` not covered by `b`, counting repeats. */
function minus(a: Map<string, number>, b: Map<string, number>): string[] {
  const out: string[] = [];
  for (const [w, n] of a) for (let i = 0; i < n - (b.get(w) ?? 0); i++) out.push(w);
  return out;
}

/**
 * Our words that do not line up with the PDF's word sequence (longest common subsequence). Catches substitutions a
 * bag-of-words check misses, such as "3:1" changed to "2:1" when "2" occurs elsewhere on the page. Returns each
 * unaligned run with a few words of context.
 */
export function unaligned(ours: string[], pdf: string[]): string[] {
  const n = ours.length, m = pdf.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  // A word may also match two adjacent PDF fragments ("dis" + "play", split around an inline icon).
  const split = (i: number, j: number) => j + 1 < m && ours[i] === pdf[j]! + pdf[j + 1]!;
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i]![j] = ours[i] === pdf[j] ? dp[i + 1]![j + 1]! + 1
      : split(i, j) ? dp[i + 1]![j + 2]! + 1
      : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const bad: number[] = [];
  for (let i = 0, j = 0; i < n;) {
    if (j < m && ours[i] === pdf[j]) { i++; j++; }
    else if (j < m && split(i, j)) { i++; j += 2; }
    else if (j < m && dp[i]![j + 1]! >= dp[i + 1]![j]!) j++;
    else bad.push(i++);
  }
  const runs: string[] = [];
  for (let k = 0; k < bad.length;) {
    let e = k;
    while (e + 1 < bad.length && bad[e + 1]! - bad[e]! <= 3) e++;
    const a = bad[k]!, b = bad[e]!;
    runs.push(`…${ours.slice(Math.max(0, a - 3), a).join(' ')} [${ours.slice(a, b + 1).join(' ')}] ${ours.slice(b + 1, b + 4).join(' ')}…`);
    k = e + 1;
  }
  return runs;
}

/**
 * Row-by-row check for a table keyed by its first column (unique values, such as menu numbers): each row's words must
 * equal the words on its printed lines, from the line starting with its key up to the next row's key. Robust to cells
 * that wrap onto several lines, and catches any wrong value in a row. Returns the rows that differ.
 */
export function keyedRowCheck(rows: string[][], layout: string): string[] | undefined {
  const keys = rows.map((r) => r[0]?.trim() ?? '');
  if (keys.some((k) => !k) || new Set(keys).size !== keys.length) return undefined;
  const lines = bodyText(layout).split('\n');
  const first = (l: string) => l.trim().split(/\s+/)[0] ?? '';
  const keySet = new Set(keys);
  const problems: string[] = [];
  rows.forEach((row, i) => {
    const start = lines.findIndex((l) => first(l) === keys[i]);
    if (start < 0) { problems.push(`row ${keys[i]}: not found in the PDF`); return; }
    let end = start + 1;
    while (end < lines.length && lines[end]!.trim() && !keySet.has(first(lines[end]!)) && !/^\s*※?\d:\s/.test(lines[end]!.replace(/\uf0f8/g, ''))) end++;
    const theirs = bag(words(lines.slice(start, end).join(' ')));
    const ours = bag(words(row.join(' ')));
    const extra = minus(ours, theirs), lost = minus(theirs, ours);
    if (extra.length || lost.length) problems.push(`row ${keys[i]}: ours has [${extra.join(' ')}], PDF has [${lost.join(' ')}]`);
  });
  return problems;
}

/** A word the text layer split in two ("dis" + "play" around an inline icon) is neither invented nor missing. */
function rejoin(invented: string[], missing: string[]): { invented: string[]; missing: string[] } {
  const inv = [...invented];
  const mis = [...missing];
  for (let i = inv.length - 1; i >= 0; i--) {
    const w = inv[i]!;
    for (let k = 1; k < w.length; k++) {
      const a = mis.indexOf(w.slice(0, k));
      const b = mis.indexOf(w.slice(k));
      if (a >= 0 && b >= 0 && a !== b) {
        for (const j of [a, b].sort((x, y) => y - x)) mis.splice(j, 1);
        inv.splice(i, 1);
        break;
      }
    }
  }
  return { invented: inv, missing: mis };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let failed = false;
  const only = process.argv.slice(2);
  for (const slug of only.length ? only : sectionSlugs()) {
    const s = loadSection(slug);
    const earlier = (p: number) => s.blocks.filter((b) => b.type === 'heading' && (b.page ?? p) < p).map((b) => blockText(b));
    const pageWords = new Map(s.pages.map((p) => [p, words(bodyText(pageText(pdfPage(p)), earlier(p)))]));
    // Tables are checked row by row against the layout text (the plain text layer reads a table column by column).
    const layoutWords = new Map(s.pages.map((p) => [p, words(bodyText(pageLayoutText(pdfPage(p))))]));
    const pdfWords = [...pageWords.values()].flat();
    const pdf = bag(pdfWords);
    const checked = s.blocks.filter((b) => !b.transcribed);
    const transcribed = s.blocks.filter((b) => b.transcribed);
    const oursWords = words(checked.map((b) => blockText(b, { dropCode: true })).join('\n'));
    const ours = bag(oursWords);
    // Word order is checked within each block, against its own page: the text layer's column order need not match ours.
    const order = checked.flatMap((b) => {
      if (b.type === 'table' && b.page) {
        const rowCheck = keyedRowCheck(b.rows, pageLayoutText(pdfPage(b.page)));
        if (rowCheck) return rowCheck;
      }
      const stream = b.page ? (b.type === 'table' ? layoutWords : pageWords).get(b.page) : undefined;
      return unaligned(words(blockText(b, { dropCode: true })), stream ?? pdfWords);
    });
    const withAlt = bag(words(s.blocks.map((b) => blockText(b, { includeAlt: true })).join('\n')));
    const { invented, missing } = rejoin(minus(ours, pdf), minus(pdf, withAlt));
    const total = [...pdf.values()].reduce((a, b) => a + b, 0);
    const pct = (((total - missing.length) / total) * 100).toFixed(1);
    if (invented.length || order.length) failed = true;
    console.log(`\n${slug} (pp. ${s.pages.join(', ')}): ${pct}% of ${total} PDF words covered`);
    console.log(`  invented (${invented.length}): ${invented.join(' ') || '—'}`);
    console.log(`  out of sequence (${order.length})${order.map((r) => `\n    ${r}`).join('') || ': —'}`);
    console.log(`  missing  (${missing.length}): ${missing.join(' ') || '—'}`);
    if (transcribed.length) console.log(`  transcribed from drawings, check by eye (${transcribed.length}): ${transcribed.map((b) => `${b.type} “${blockText(b).split('\n')[0]?.slice(0, 40)}”`).join('; ')}`);
  }
  process.exit(failed ? 1 : 0);
}
