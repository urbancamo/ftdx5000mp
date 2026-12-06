// The knowledge corpus as source-agnostic data. The official manual is the first source; groups.io and other
// web sources arrive later as further `SourceKind`s with their own adapters. Nothing here may know about one
// particular source beyond its kind: the search, the Ask flow and the UI treat every document the same way.
//
// Attribution is structural: a Document cannot be built without its source, author and link, and every Chunk
// points back to its Document, so any answer can cite who said what, and where.

/** Where content came from. Add a kind when a new adapter is written. */
export type SourceKind = 'manual' | 'groupsio' | 'web';

/** How much weight a reader should give it: the manufacturer's text, or the community's experience. */
export type Authority = 'official' | 'community';

export interface Author {
  name: string;          // as the source credits it: "Yaesu Musen Co., Ltd.", a member's display name, a callsign
  url?: string;          // profile or homepage, when the source has one
}

/** A citation target: always a link a reader can follow. */
export interface Attribution {
  author: Author;
  url: string;           // the page, post or manual section; for the manual also see `pdfPage`
  title: string;
  publishedAt?: string;  // ISO 8601
  updatedAt?: string;    // ISO 8601
}

/** Inline text supports only **bold**, *italic* and `code`; renderers turn it into elements, never raw HTML. */
export type Inline = string;

/** One unit of content. Every block keeps the original PDF page it came from (manual only). */
export type Block = (
  | { type: 'heading'; level: 2 | 3 | 4; text: Inline; id: string }
  | { type: 'p'; text: Inline }
  | { type: 'list'; ordered: boolean; items: Inline[] }
  | { type: 'note'; tone: 'note' | 'caution' | 'warning' | 'tip'; text: Inline }
  | { type: 'table'; caption?: Inline; header: Inline[]; rows: Inline[][] }
  | { type: 'figure'; src: string; alt: string; caption?: Inline }
  | { type: 'quote'; text: Inline; cite?: Attribution }
) & { pdfPage?: number };

/** One citable thing: a manual section, a forum topic or post, a web page. */
export interface Document {
  id: string;            // stable: `manual/<section-slug>`, `groupsio/<group>/<topic-id>`, …
  source: SourceKind;
  authority: Authority;
  attribution: Attribution;
  /** Heading path for context in chunks and search results: ["Operation", "CW", "Keyer"]. */
  path: string[];
  blocks: Block[];
  /** Manual sections a community document is about, so the viewer can link "community notes" to them. */
  relatesTo?: string[];
}

/** What the index stores and the search returns: a slice of one document, small enough to quote. */
export interface Chunk {
  id: string;            // `${documentId}#${n}`
  documentId: string;
  /** Heading path, then the text: what gets embedded and keyword-indexed. */
  text: string;
  /** Deep link within the document (a heading id or post id), so a citation lands on the right place. */
  anchor?: string;
  pdfPages?: number[];
}
