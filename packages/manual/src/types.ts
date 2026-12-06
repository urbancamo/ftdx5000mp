import type { Document } from '@ftdx5000/corpus';

/** Where a figure was cut from: a printed page and a box in PDF points (A4: 595 × 842, origin top-left). */
export interface FigureSource { page: number; box: [x0: number, y0: number, x1: number, y1: number] }

/**
 * One section of the operating manual as stored in `content/<slug>.json`: a corpus Document plus its provenance.
 * Inline conventions: front-panel controls as printed, in bold brackets (`**[MENU]**`); display icons and indications as
 * `code`; menu items in bold as printed (`**063 A1A BK-IN**`).
 */
export interface ManualSection extends Document {
  source: 'manual';
  authority: 'official';
  /** Printed pages this section was converted from. */
  pages: number[];
  /** Set once a person has checked the section against the PDF. The pipeline never overwrites a reviewed section. */
  reviewed: boolean;
  /** Crop boxes for the figures, keyed by the figure block's `src`. */
  figures: Record<string, FigureSource>;
}
