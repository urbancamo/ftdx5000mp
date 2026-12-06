import type { Inline } from './types.ts';

/** Inline text as a tree: plain text, bold, italic, code (display icons) and line breaks. No HTML is ever produced. */
export type InlineNode =
  | { kind: 'text'; text: string }
  | { kind: 'strong' | 'em'; children: InlineNode[] }
  | { kind: 'code'; text: string }
  | { kind: 'br' };

/**
 * Parse the restricted inline markup: `***x***`, `**x**`, `*x*`, `` `x` `` and `\n`. Unmatched markers are kept as
 * literal text, so malformed input degrades to plain text rather than losing words.
 */
export function parseInline(src: Inline): InlineNode[] {
  const out: InlineNode[] = [];
  let text = '';
  const pushText = () => { if (text) { out.push({ kind: 'text', text }); text = ''; } };
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (c === '\n') { pushText(); out.push({ kind: 'br' }); i++; continue; }
    if (c === '`') {
      const end = src.indexOf('`', i + 1);
      if (end > i + 1) { pushText(); out.push({ kind: 'code', text: src.slice(i + 1, end) }); i = end + 1; continue; }
    }
    if (c === '*') {
      const run = src.startsWith('***', i) ? 3 : src.startsWith('**', i) ? 2 : 1;
      const marker = '*'.repeat(run);
      const end = findClose(src, i + run, marker);
      if (end > i + run) {
        pushText();
        const inner = parseInline(src.slice(i + run, end));
        if (run === 3) out.push({ kind: 'strong', children: [{ kind: 'em', children: inner }] });
        else out.push({ kind: run === 2 ? 'strong' : 'em', children: inner });
        i = end + run;
        continue;
      }
    }
    text += c;
    i++;
  }
  pushText();
  return out;
}

/** The index of the closing marker, skipping code spans and longer runs of `*` (a `**` is not a closing `*`); -1 if none. */
function findClose(src: string, from: number, marker: string): number {
  for (let j = from; j < src.length; j++) {
    if (src[j] === '`') {
      const e = src.indexOf('`', j + 1);
      if (e > j) { j = e; continue; }
    }
    if (!src.startsWith(marker, j)) continue;
    if (marker.length < 3 && src[j + marker.length] === '*') { j += marker.length; continue; }
    return j;
  }
  return -1;
}
