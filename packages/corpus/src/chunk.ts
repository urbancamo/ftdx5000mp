import { blockText, plainInline } from './text.ts';
import type { Block, Chunk, Document } from './types.ts';

export interface ChunkOptions {
  /** Soft limit on a chunk's body: blocks are added until the next would pass it. A single larger block stays whole. */
  maxChars?: number;
}

/** The body of a chunk for a heading that has only a drawing to show. */
export const DRAWING = '[A drawing, with no text to quote.]';

/**
 * Split a document into chunks for search and retrieval. A chunk never crosses a heading, and never splits a block
 * (a table, list or procedure stays in one piece). Each chunk carries its heading path, the anchor of the nearest
 * heading (so a citation can link to the right place) and the printed pages it spans.
 */
export function chunkDocument(doc: Document, { maxChars = 1500 }: ChunkOptions = {}): Chunk[] {
  const title = plainInline(doc.attribution.title);
  const chunks: Chunk[] = [];
  const stack: { level: number; text: string; id: string }[] = [];
  let pending: Block[] = [];
  let size = 0;
  let covered = false; // whether the heading in force has a chunk yet
  const onlyDrawings = doc.blocks.every((b) => b.type === 'heading' || !blockText(b).trim());

  const flush = () => {
    const words = pending.map((b) => blockText(b)).filter((t) => t.trim()).join('\n');
    // A heading with only a drawing under it has nothing to index but where it is: without this it could never be found
    // or cited. Above the first heading there is no place to name, unless the whole document is drawings.
    const drawing = !words && !covered && (stack.length > 0 || onlyDrawings) && pending.some((b) => b.type === 'figure');
    const body = drawing ? DRAWING : words;
    if (body.trim()) {
      const heading = [title, ...stack.map((h) => h.text)];
      const pages = [...new Set(pending.flatMap((b) => (b.page === undefined ? [] : [b.page])))].sort((a, b) => a - b);
      const first = pending[0]?.type === 'quote' ? pending[0].cite : undefined;
      const cite = first && pending.every((b) => b.type === 'quote' && b.cite?.url === first.url) ? first : undefined;
      const generated = pending.every((b) => b.type === 'note' && b.generated);
      chunks.push({
        id: `${doc.id}#${chunks.length}`,
        documentId: doc.id,
        heading,
        text: `${heading.join(' › ')}\n${body}`,
        ...(stack.length ? { anchor: stack.at(-1)!.id } : {}),
        ...(pages.length ? { pages } : {}),
        ...(cite ? { cite } : {}),
        ...(generated ? { generated: true as const } : {}),
      });
      covered = true;
    }
    pending = [];
    size = 0;
  };

  for (const b of doc.blocks) {
    if (b.type === 'heading') {
      flush();
      covered = false;
      while (stack.length && stack.at(-1)!.level >= b.level) stack.pop();
      stack.push({ level: b.level, text: plainInline(b.text), id: b.id });
      continue;
    }
    const len = blockText(b).length;
    if (size && size + len > maxChars) flush(); // a picture with no caption stays with what follows it
    pending.push(b);
    size += len;
  }
  flush();
  return chunks;
}
