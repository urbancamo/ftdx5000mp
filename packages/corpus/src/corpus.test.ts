import { blockText } from './text.ts';
import { chunkDocument } from './chunk.ts';
import { parseInline } from './inline.ts';
import type { Document } from './types.ts';

describe('parseInline', () => {
  it('parses bold, italic, bold-italic, code and line breaks', () => {
    expect(parseInline('Press **[MENU]** then *wait*.\n`MONI` ***now***')).toEqual([
      { kind: 'text', text: 'Press ' },
      { kind: 'strong', children: [{ kind: 'text', text: '[MENU]' }] },
      { kind: 'text', text: ' then ' },
      { kind: 'em', children: [{ kind: 'text', text: 'wait' }] },
      { kind: 'text', text: '.' },
      { kind: 'br' },
      { kind: 'code', text: 'MONI' },
      { kind: 'text', text: ' ' },
      { kind: 'strong', children: [{ kind: 'em', children: [{ kind: 'text', text: 'now' }] }] },
    ]);
  });
  it('keeps unmatched markers as text, and never emits HTML', () => {
    expect(parseInline('5 * 3 <b>')).toEqual([{ kind: 'text', text: '5 * 3 <b>' }]);
  });
  it('allows code inside bold', () => {
    expect(parseInline('**a `B` c**')).toEqual([{ kind: 'strong', children: [{ kind: 'text', text: 'a ' }, { kind: 'code', text: 'B' }, { kind: 'text', text: ' c' }] }]);
  });
});

const doc: Document = {
  id: 'operating-manual/x', source: 'manual', authority: 'official', collection: 'operating-manual', path: ['Chapter'],
  attribution: { author: { name: 'Yaesu' }, url: '/library/operating-manual/x', title: 'Manual — X' },
  blocks: [
    { type: 'p', text: 'Intro.', page: 1 },
    { type: 'heading', level: 2, id: 'a', text: 'A **one**', page: 1 },
    { type: 'p', text: 'x'.repeat(30), page: 1 },
    { type: 'p', text: 'y'.repeat(30), page: 2 },
    { type: 'figure', src: 'f.png', alt: 'secret alt', page: 2 },
    { type: 'heading', level: 3, id: 'b', text: 'B', page: 2 },
    { type: 'p', text: 'z', page: 3 },
    { type: 'heading', level: 2, id: 'c', text: 'C', page: 3 },
    { type: 'p', text: 'w', page: 3 },
  ],
};

describe('chunkDocument', () => {
  const chunks = chunkDocument(doc, { maxChars: 40 });
  it('splits at headings and at the size limit, never inside a block', () => {
    expect(chunks.map((c) => c.heading)).toEqual([['Manual — X'], ['Manual — X', 'A one'], ['Manual — X', 'A one'], ['Manual — X', 'A one', 'B'], ['Manual — X', 'C']]);
  });
  it('records anchors and printed pages', () => {
    expect(chunks.map((c) => [c.anchor, c.pages])).toEqual([[undefined, [1]], ['a', [1]], ['a', [2]], ['b', [3]], ['c', [3]]]);
  });
  it('prefixes the heading path and leaves alt text out', () => {
    expect(chunks[3]!.text).toBe('Manual — X › A one › B\nz');
    expect(chunks.map((c) => c.text).join()).not.toContain('secret alt');
  });
});

describe('a note added by someone other than the author', () => {
  const by = { author: { name: 'FTDX5000MP Information Repository' }, url: '/about', title: 'Site note' };
  it('says whose it is wherever its words go, so it is never read as the source’s own', () => {
    expect(blockText({ type: 'note', tone: 'note', text: 'Printed as 05-04.', by })).toBe('Note added by FTDX5000MP Information Repository, not part of the printed text:\nPrinted as 05-04.');
  });
});

describe('a heading with only a picture under it', () => {
  it('still gets a chunk, saying it is a drawing, so that search and Ask can point to it', () => {
    const doc: Document = {
      id: 'p/s', source: 'manual', authority: 'official', collection: 'p', path: [],
      attribution: { author: { name: 'A' }, url: '/library/p/s', title: 'Book — DSP Unit Circuit Diagram' },
      blocks: [
        { type: 'heading', level: 2, id: 'dsp-unit', text: 'DSP Unit', page: 211 },
        { type: 'figure', src: 'figures/a.png', alt: 'the site’s description', page: 211 },
        { type: 'heading', level: 2, id: 'empty', text: 'Nothing under this', page: 212 },
      ],
    };
    expect(chunkDocument(doc)).toEqual([{
      id: 'p/s#0', documentId: 'p/s', heading: ['Book — DSP Unit Circuit Diagram', 'DSP Unit'],
      text: 'Book — DSP Unit Circuit Diagram › DSP Unit\n[A drawing, with no text to quote.]', anchor: 'dsp-unit', pages: [211],
    }]);
  });

  const book = (blocks: Document['blocks']): Document => ({
    id: 'p/s', source: 'manual', authority: 'official', collection: 'p', path: [],
    attribution: { author: { name: 'A' }, url: '/library/p/s', title: 'T' }, blocks,
  });

  it('gets one among headings that have words, too', () => {
    const chunks = chunkDocument(book([
      { type: 'heading', level: 2, id: 'a', text: 'A', page: 1 },
      { type: 'figure', src: 'figures/a.png', alt: 'x', page: 1 },
      { type: 'heading', level: 2, id: 'b', text: 'B', page: 2 },
      { type: 'p', text: 'Words.', page: 2 },
    ]));
    expect(chunks.map((c) => [c.anchor, c.pages, c.text])).toEqual([
      ['a', [1], 'T › A\n[A drawing, with no text to quote.]'],
      ['b', [2], 'T › B\nWords.'],
    ]);
  });

  it('adds none for a picture beside words under the same heading, or above the first heading', () => {
    const chunks = chunkDocument(book([
      { type: 'figure', src: 'figures/top.png', alt: 'x', page: 1 },
      { type: 'heading', level: 2, id: 'a', text: 'A', page: 1 },
      { type: 'p', text: 'Words that fill a chunk.', page: 1 },
      { type: 'figure', src: 'figures/a.png', alt: 'x', page: 1 },
    ]), { maxChars: 10 });
    expect(chunks.map((c) => c.text)).toEqual(['T › A\nWords that fill a chunk.']);
    // A picture ahead of a block too long to share its chunk is still beside those words.
    expect(chunkDocument(book([
      { type: 'heading', level: 2, id: 'a', text: 'A', page: 1 },
      { type: 'figure', src: 'figures/a.png', alt: 'x', page: 1 },
      { type: 'p', text: 'Words that fill a chunk.', page: 1 },
    ]), { maxChars: 10 }).map((c) => c.text)).toEqual(['T › A\nWords that fill a chunk.']);
  });
});

describe('generated text', () => {
  it('marks a chunk that is wholly generated, so it is never taken for a source’s own words', () => {
    const doc: Document = {
      id: 'c/1', source: 'groupsio', authority: 'community', collection: 'c', path: [],
      attribution: { author: { name: 'Ann' }, url: 'u', title: 'T' },
      blocks: [
        { type: 'heading', level: 2, id: 'summary', text: 'Summary' },
        { type: 'note', tone: 'note', label: 'Summary (generated)', text: 'S', generated: true },
        { type: 'heading', level: 2, id: 'msg-1', text: 'Ann' },
        { type: 'quote', text: 'Q', cite: { author: { name: 'Ann' }, url: 'u1', title: 'T' } },
      ],
    };
    expect(chunkDocument(doc).map((c) => c.generated)).toEqual([true, undefined]);
  });
});
