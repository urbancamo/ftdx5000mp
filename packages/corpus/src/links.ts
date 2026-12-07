// Links from names in the text to what the library holds about them. The record is data beside the content, never
// markup inside it: a span says which characters of which piece of text point at which entry.
import { parseInline, type InlineNode } from './inline.ts';
import type { Block, Inline } from './types.ts';

/** A place in the library. `heading` is the nearest heading's plain text. */
export interface Place { section: string; anchor: string | null; heading: string | null; page?: number }

export interface RefFact { label: string; value: string; at: Place }

/** Something that can be linked to, and where the library speaks of it. `key` is `<category>/<id>`. */
export interface RefEntry {
  key: string; category: string; id: string; name: string;
  home: Place;
  /** Further descriptions of the same thing: a pair of controls, a pinout. */
  also?: Place[];
  facts: RefFact[]; mentions: Place[];
}

/** `start`/`end` index `linkText(source)`; `text` is that slice, kept to detect a stale record. */
/** A span with an `href` is a direct link: it goes there, and has no entry or summary. */
export interface LinkSpan { start: number; end: number; text: string; to: string; note?: string; href?: string }

/** One section's links, keyed `<block index>:<slot>`. */
export type SectionLinks = Record<string, LinkSpan[]>;

export interface Slot { slot: string; text: Inline }

/** The pieces of a block's text that may carry links. Figures and notes the site added have none. */
export function slotsOf(block: Block): Slot[] {
  const slots: Slot[] = [];
  const add = (slot: string, text: Inline | undefined) => { if (text) slots.push({ slot, text }); };
  const each = (name: string, texts: Inline[] | undefined) => texts?.forEach((t, i) => add(`${name}.${i}`, t));
  switch (block.type) {
    case 'heading':
    case 'p':
    case 'quote':
      add('text', block.text);
      break;
    case 'list':
      each('items', block.items);
      break;
    case 'note':
      if (block.by) break;
      add('text', block.text);
      each('items', block.items);
      break;
    case 'table':
      add('caption', block.caption);
      each('header', block.header);
      block.rows.forEach((row, r) => each(`rows.${r}`, row));
      each('footnotes', block.footnotes);
      break;
  }
  return slots;
}

/** Inline text as the reader sees it, without its markers: the coordinates link spans are given in. */
export function linkText(src: Inline): string {
  const read = (nodes: InlineNode[]): string => nodes.map((n) =>
    n.kind === 'br' ? '\n' : n.kind === 'text' || n.kind === 'code' ? n.text : read(n.children)).join('');
  return read(parseInline(src));
}
