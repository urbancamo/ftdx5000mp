import type { Block, Inline } from './types.ts';

/** Inline markup removed: `**bold**`, `*italic*` and `` `code` `` become their plain text. */
export function plainInline(text: Inline, { dropCode = false } = {}): string {
  return text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').replace(/`(.+?)`/g, dropCode ? '' : '$1');
}

/**
 * The source's own words in a block, as plain text (an added note names its author first). Figure alt text is ours, not the source's, so it is left out unless
 * `includeAlt` is set (it is useful for search, but must not be mistaken for quoted content).
 */
export function blockText(b: Block, { includeAlt = false, dropCode = false } = {}): string {
  const parts: string[] = [];
  switch (b.type) {
    case 'heading': case 'p': parts.push(b.text); break;
    case 'list': parts.push(...b.items); break;
    case 'note':
      // Said in the text itself, so search results and retrieved passages carry the attribution with the words.
      if (b.by) parts.push(`Note added by ${b.by.author.name}, not part of the printed text:`);
      parts.push(...[b.label, b.text].filter((x): x is string => !!x), ...(b.items ?? [])); break;
    case 'table': parts.push(...(b.caption ? [b.caption] : []), ...b.header, ...b.rows.flat(), ...(b.footnotes ?? [])); break;
    case 'figure': parts.push(...(b.caption ? [b.caption] : []), ...(includeAlt ? [b.alt] : [])); break;
    case 'quote': if (b.literal) return b.text; parts.push(b.text); break;
  }
  return parts.map((t) => plainInline(t, { dropCode })).join('\n');
}
