import type { Block, RefEntry } from '@ftdx5000/corpus';
import type { ManualSection } from '@ftdx5000/library';

/** An entry before the record has found where it is mentioned. */
export type CatalogueEntry = Omit<RefEntry, 'mentions'>;

/** `href` makes a direct link, which needs no entry. */
export interface Found { start: number; end: number; to: string; note?: string; href?: string }
export interface Skipped { text: string; reason: string }

/** One kind of thing that can be linked. A new kind is a new Category; the record builder does not change. */
export interface Category {
  id: string;
  entries(sections: ManualSection[]): CatalogueEntry[];
  /** `plain` is text as the reader sees it (`linkText`). */
  find(plain: string, entries: CatalogueEntry[]): { found: Found[]; skipped: Skipped[] };
  /** Cells that are always linked, whatever the text around them: a list's own number for each of its rows. */
  fixed?(section: ManualSection, block: Block): { slot: string; to: string }[];
}
