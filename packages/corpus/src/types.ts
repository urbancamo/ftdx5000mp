// The knowledge corpus as source-agnostic data. Yaesu's manuals are the first sources; groups.io and other
// web sources arrive later as further `SourceKind`s with their own adapters. Nothing here may know about one
// particular source beyond its kind: the search, the Ask flow and the UI treat every document the same way.
//
// Attribution is structural: a Document cannot be built without its source, author and link, and every Chunk
// points back to its Document, so any answer can cite who said what, and where.

/** Where content came from. Add a kind when a new adapter is written. */
/** `manual`: a manufacturer's publication converted from its PDF (operating manual, CAT reference, accessory manuals). */
export type SourceKind = 'manual' | 'groupsio' | 'web';

/** How much weight a reader should give it: the manufacturer's text, or the community's experience. */
export type Authority = 'official' | 'community';

export interface Author {
  name: string;          // as the source credits it: "Yaesu Musen Co., Ltd.", a member's display name, a callsign
  url?: string;          // profile or homepage, when the source has one
  id?: string;           // the source's own id for them ("groupsio:123"), by which their words can be withdrawn
}

/** A citation target: always a link a reader can follow. */
export interface Attribution {
  author: Author;
  url: string;           // the page, post or manual section (site-relative for our own pages: `/library/<publication>/<slug>`)
  title: string;
  /** The work this is part of, cited with it: a publication, a forum group, a web site. */
  container?: { title: string; url: string };
  publishedAt?: string;  // ISO 8601
  updatedAt?: string;    // ISO 8601
}

/**
 * Inline text supports only **bold**, *italic* and `code`, and `\n` for a paragraph break inside a list item or note;
 * renderers turn it into elements, never raw HTML.
 */
export type Inline = string;

/** One unit of content. Paged sources (manuals) record the printed page each block came from. */
export type Block = (
  | { type: 'heading'; level: 2 | 3 | 4; text: Inline; id: string }
  | { type: 'p'; text: Inline }
  /** `start` continues a numbered procedure after a block placed between its steps. */
  | { type: 'list'; ordered: boolean; start?: number; items: Inline[] }
  /** A boxed aside. `label` keeps the source's own word ("Advice", "Note", "Important Note"); text, items or both. */
  /** `by` marks a note added to the source by someone else (an erratum): never the source's own words. */
  | { type: 'note'; tone: 'note' | 'caution' | 'warning' | 'tip'; label?: string; text?: Inline; items?: Inline[]; by?: Attribution; generated?: true }
  | { type: 'table'; caption?: Inline; header: Inline[]; rows: Inline[][]; footnotes?: Inline[] }
  | { type: 'figure'; src: string; alt: string; caption?: Inline }
  /** `literal`: the text is someone's own words to be shown as typed, with no inline markup read into it. */
  | { type: 'quote'; text: Inline; cite?: Attribution; literal?: true }
) & {
  page?: number;
  /** Read from a drawing rather than the source's text layer (e.g. connector pin labels): needs a human check. */
  transcribed?: true;
};

/** One citable thing: a manual section, a forum topic or post, a web page. */
export interface Document {
  id: string;            // stable: `<publication>/<section-slug>`, `groupsio/<group>/<topic-id>`, …
  source: SourceKind;
  authority: Authority;
  /**
   * The collection it belongs to, for browsing and filtering: a publication (`operating-manual`, `cat-reference`), a
   * forum group, a web site. Sources add collections without code changes elsewhere.
   */
  collection: string;
  attribution: Attribution;
  /** Heading path for context in chunks and search results: ["Operation", "CW", "Keyer"]. */
  path: string[];
  blocks: Block[];
  /** Another document to prefer where the two differ (an older printing of the same facts). Shown with this one. */
  defersTo?: { title: string; url: string };
  /** Manual sections a community document is about, so the viewer can link "community notes" to them. */
  relatesTo?: string[];
  /** How far a community document can be relied on, for ranking and for the reader to see. */
  reliability?: { kind: string; outcome: string; agreeing: number; caveats: string[] };
}

/** What the index stores and the search returns: a slice of one document, small enough to quote. */
export interface Chunk {
  id: string;            // `${documentId}#${n}`
  documentId: string;
  /** Where in the document the chunk sits: the document's title, then the headings above it. Shown with results. */
  heading: string[];
  /** Heading path, then the text: what gets embedded and keyword-indexed. */
  text: string;
  /** Deep link within the document (a heading id or post id), so a citation lands on the right place. */
  anchor?: string;
  /** Printed pages the chunk spans, for paged sources. */
  pages?: number[];
  /** Whose words these are, when the whole chunk quotes one thing other than the document itself (a forum post). */
  cite?: Attribution;
  /** Written by a model (a summary), not by any source: never cited as anyone's words. */
  generated?: true;
}
