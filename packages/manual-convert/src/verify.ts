// Step 4: check a converted section against the PDF's text layer, word by word.
//  - "invented": words in our text (headings, paragraphs, lists, notes, tables, captions) that the PDF pages do not have.
//    Should be empty: anything here is a transcription error or an addition.
//    Blocks marked `transcribed` (read from drawings, which have no text layer) are left out and listed for a human check.
//    `code` spans (display icons, drawn as pictures in the PDF) are left out of this check too.
//  - "missing": PDF words found nowhere in the section, not even in figure alt text. Usually labels inside drawings;
//    anything else is dropped content.
// Usage: node src/verify.ts [publication] [slug…]   Exit code 1 if any section has invented words.
import { blockText, plainInline } from '@ftdx5000/corpus';
import { loadSection, sectionSlugs } from './content.ts';
import { select } from './publications.ts';

/** The operating manual's running footer, the default for `bodyText`. */
const OM_FURNITURE = [/^\s*Page \d+\s*$/, /^\s*FTDX5000 OPERATING MANUAL\s*$/];

/** Lower-case word tokens; hyphens and soft line-break hyphenation are dropped so "PL-259" and "PL259" agree. */
export function words(text: string): string[] {
  return text
    .replace(/[\u2460-\u2473\u3251-\u325f\u32b1-\u32bf]|〔\d+〕/g, ' ') // callout numbers (①…㊿, then 〔51〕…): drawn as graphics, not in the text layer
    .replace(/[►▶◄◀▲▼\uf074\uf075]/g, '') // arrow glyphs in button names ([A►M]; U+F075 in the text layer)
    .replace(/[¹²³]/g, ' $&') // footnote marks: the PDF sets them apart (※1), so "COLOR¹" is "color 1"
    .normalize('NFKC')
    .replace(/[\u0300-\u036f]/g, '') // combining marks (overbars on prosigns such as S̅N̅)
    .toLowerCase()
    .replace(/[‐-―−-]/g, '')
    .replace(/[’‘]/g, "'")
    .split(/[^a-z0-9µμ'±~°]+/)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter(Boolean);
}

/**
 * A page's text without the running header (first line, in capitals; unless the publication has none) and the
 * publication's running footer lines (`furniture`; by default the operating manual's "Page n" and "FTDX5000 OPERATING
 * MANUAL").
 */
export function bodyText(raw: string, repeated: string[] = [], furniture: RegExp[] = OM_FURNITURE, runningHeader = true): string {
  const lines = raw.split('\n');
  const first = lines.findIndex((l) => l.trim());
  if (runningHeader && first >= 0 && /^[A-Z0-9 &/().,:-]+$/.test(lines[first]!.trim())) lines.splice(first, 1);
  // A subsection heading from an earlier page, repeated at the top of this one as a running header.
  const next = lines.findIndex((l) => l.trim());
  if (next >= 0 && repeated.some((h) => h.toUpperCase() === lines[next]!.trim().toUpperCase())) lines.splice(next, 1);
  return lines
    .filter((l) => !l.trim() || !furniture.some((f) => f.test(l)))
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
 * Row-by-row check for a table whose first column starts each printed row (menu numbers, item names): each row's words
 * must equal the words on its printed lines, from the line that begins with its first cell up to the line that begins
 * the next row. Rows are found in order. Robust to cells that wrap onto several lines; catches any wrong value in a row.
 * Returns the rows that differ, or undefined when the rows cannot be located (the caller falls back to a sequence check).
 */
export function keyedRowCheck(rows: string[][], layout: string, opts: { furniture?: RegExp[]; runningHeader?: boolean; after?: string } = {}): string[] | undefined {
  const keys = rows.map((r) => words(plainInline(r[0] ?? '')));
  if (keys.some((k) => k.length === 0)) return undefined;
  const rawLines = bodyText(layout, [], opts.furniture, opts.runningHeader ?? true).split('\n');
  const lines = rawLines.map((l) => words(l.replace(/\uf0f8/g, ' ')));
  const startsWith = (line: string[], key: string[]) => key.every((w, i) => line[i] === w);
  const starts: number[] = [];
  // Tables that repeat the same row keys (the CAT reference's Set/Read/Answer) are located after their own heading.
  const after = opts.after ? words(opts.after) : [];
  let from = after.length ? lines.findIndex((l) => startsWith(l, after)) + 1 : 0;
  if (after.length && from === 0) return undefined;
  for (const key of keys) {
    const at = lines.findIndex((l, i) => i >= from && startsWith(l, key));
    if (at < 0) return undefined;
    starts.push(at);
    from = at + 1;
  }
  // Table footnotes: "※1: …", "※: …" (the ※ arrives as U+F0F8) or "1: …".
  const isFootnote = (i: number) => /^\s*(?:[※\uf0f8]\d?|\d)\s*:/.test(rawLines[i] ?? '');
  const problems: string[] = [];
  rows.forEach((row, i) => {
    let end = starts[i]! + 1;
    const stop = starts[i + 1] ?? lines.length;
    while (end < stop && lines[end]!.length && !isFootnote(end)) end++;
    const theirs = bag(lines.slice(starts[i]!, end).flat());
    const ours = bag(words(row.map((c) => plainInline(c)).join(' ')));
    // Only our surplus words are reported: printed lines can also carry text from a neighbouring column, so PDF surplus
    // is not an error here (a value dropped from our row still shows up in the section's "missing" check).
    const extra = minus(ours, theirs), lost = minus(theirs, ours);
    if (extra.length) problems.push(`row “${plainInline(row[0] ?? '')}”: ours has [${extra.join(' ')}], PDF has [${lost.join(' ')}]`);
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
  for (const { pub, pdf, slugs } of select(process.argv.slice(2))) {
    const body = (raw: string, repeated: string[] = []) => bodyText(raw, repeated, pub.furniture, pub.runningHeader ?? true);
    for (const slug of slugs.length ? slugs : sectionSlugs(pub.id)) {
      const s = loadSection(pub.id, slug);
      const earlier = (p: number) => s.blocks.filter((b) => b.type === 'heading' && (b.page ?? p) < p).map((b) => blockText(b));
      const pageWords = new Map(s.pages.map((p) => [p, words(body(pdf.pageText(p), earlier(p)))]));
      // Tables are checked row by row against the layout text (the plain text layer reads a table column by column).
      const layoutWords = new Map(s.pages.map((p) => [p, words(body(pdf.pageLayoutText(p)))]));
      const pdfWords = [...pageWords.values()].flat();
      const pdfBag = bag(pdfWords);
      // Notes added by someone else are not the PDF's text, so there is nothing to check them against.
      const checked = s.blocks.filter((b) => !b.transcribed && !(b.type === 'note' && b.by));
      const transcribed = s.blocks.filter((b) => b.transcribed);
      const ours = bag(words(checked.map((b) => blockText(b, { dropCode: true })).join('\n')));
      // Word order is checked within each block, against its own page: the text layer's column order need not match ours.
      const orderAll = checked.flatMap((b) => {
        if (b.type === 'table' && b.page) {
          const heading = s.blocks.slice(0, s.blocks.indexOf(b)).reverse().find((h) => h.type === 'heading' && h.page === b.page);
          const layout = pdf.pageLayoutText(b.page);
          const rowCheck = (heading ? keyedRowCheck(b.rows, layout, { furniture: pub.furniture, runningHeader: pub.runningHeader ?? true, after: blockText(heading) }) : undefined)
            ?? keyedRowCheck(b.rows, layout, { furniture: pub.furniture, runningHeader: pub.runningHeader ?? true });
          if (rowCheck) return rowCheck;
          // Rows not locatable (cells printed over two lines, interleaved in the text): check each cell's own word order
          // against either text stream, so a number swapped inside a cell is still caught.
          const raw = pageWords.get(b.page) ?? pdfWords, lay = layoutWords.get(b.page) ?? pdfWords;
          return [b.header, ...b.rows, b.footnotes ?? []].flat().flatMap((cell) => {
            const w = words(plainInline(cell));
            const a = unaligned(w, raw);
            return a.length && unaligned(w, lay).length ? a.map((r) => `cell “${plainInline(cell)}”: ${r}`) : [];
          });
        }
        const stream = b.page ? (b.type === 'table' ? layoutWords : pageWords).get(b.page) : undefined;
        return unaligned(words(blockText(b, { dropCode: true })), stream ?? pdfWords);
      });
      const withAlt = bag(words(s.blocks.filter((b) => !(b.type === 'note' && b.by)).map((b) => blockText(b, { includeAlt: true })).join('\n')));
      const accepted = new Set(s.accepted ?? []);
      const rejoined = rejoin(minus(ours, pdfBag), minus(pdfBag, withAlt));
      const invented = rejoined.invented.filter((w) => !accepted.has(`invented:${w}`));
      const missing = rejoined.missing.filter((w) => !accepted.has(`missing:${w}`));
      const order = orderAll.filter((r) => !accepted.has(r));
      const suppressed = rejoined.invented.length + rejoined.missing.length + orderAll.length - invented.length - missing.length - order.length;
      const total = [...pdfBag.values()].reduce((a, b) => a + b, 0);
      const pct = (((total - missing.length) / total) * 100).toFixed(1);
      if (invented.length || order.length) failed = true;
      console.log(`\n${pub.id}/${slug} (pp. ${s.pages.join(', ')}): ${pct}% of ${total} PDF words covered${suppressed ? ` (${suppressed} accepted finding(s) suppressed)` : ''}`);
      console.log(`  invented (${invented.length}): ${invented.join(' ') || '—'}`);
      console.log(`  out of sequence (${order.length})${order.map((r) => `\n    ${r}`).join('') || ': —'}`);
      console.log(`  missing  (${missing.length}): ${missing.join(' ') || '—'}`);
      if (transcribed.length) console.log(`  transcribed from drawings, check by eye (${transcribed.length}): ${transcribed.map((b) => `${b.type} “${blockText(b).split('\n')[0]?.slice(0, 40)}”`).join('; ')}`);
    }
  }
  process.exit(failed ? 1 : 0);
}
