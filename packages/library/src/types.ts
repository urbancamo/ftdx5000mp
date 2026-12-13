import type { Document } from '@ftdx5000/corpus';

/** Where a figure was cut from: a printed page and a box in PDF points (A4: 595 × 842, origin top-left). */
export interface FigureSource {
  page: number;
  box: [x0: number, y0: number, x1: number, y1: number];
  /** Resolution of the cut image, 200 if not said; finely lettered drawings need more. */
  dpi?: number;
  /** Black on white: kept in sixteen shades of grey. */
  gray?: boolean;
  /** Boxes painted white after cutting: body text that the figure's box cannot go round. In PDF points, as `box`. */
  blank?: [number, number, number, number][];
}

/**
 * One section of a publication, stored as `content/<publication>/<slug>.json`: a corpus Document plus its provenance.
 * `id` is `<publication>/<slug>`, `collection` the publication's id, `attribution.container` the publication.
 * Inline conventions: callout numbers as printed (①…㊿; above 50, which Unicode lacks, as 〔51〕); front-panel controls as
 * printed, in bold brackets (`**[MENU]**`); display icons and indications as `code`; menu items in bold as printed
 * (`**063 A1A BK-IN**`).
 */
export interface ManualSection extends Document {
  source: 'manual';
  authority: 'official';
  /** Printed pages this section was converted from. */
  pages: number[];
  /** Set once a person has checked the section against the PDF. The pipeline never overwrites a reviewed section. */
  reviewed: boolean;
  /**
   * Verifier findings checked by a person and accepted as text-layer artefacts, not content errors: an out-of-sequence
   * run exactly as `verify` prints it, or `missing:<word>` / `invented:<word>`. Each is suppressed in later runs.
   */
  accepted?: string[];
  /** Crop boxes for the figures, keyed by the figure block's `src` (relative to the publication's content folder). */
  figures: Record<string, FigureSource>;
}

/** What the contents, links and pager need to know about a section, without its blocks: loaded up front by the site. */
export type SectionInfo = Pick<ManualSection, 'id' | 'collection' | 'attribution' | 'path' | 'pages' | 'reviewed' | 'defersTo'>;
