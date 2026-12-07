import type { Block, RefEntry } from '@ftdx5000/corpus';
import type { ManualSection } from '@ftdx5000/library';

/** An entry before the record has found where it is mentioned. */
export type CatalogueEntry = Omit<RefEntry, 'mentions'>;

/** `href` makes a direct link, which needs no entry. */
export interface Found { start: number; end: number; to: string; note?: string; href?: string }
export interface Skipped { text: string; reason: string }

/** What a category may need besides the words: which section, and which characters are the manual's display icons. */
export interface Context { section: string; code: [number, number][] }

/** One kind of thing that can be linked. A new kind is a new Category; the record builder does not change. */
export interface Category {
  id: string;
  entries(sections: ManualSection[]): CatalogueEntry[];
  /** `plain` is text as the reader sees it (`linkText`). */
  find(plain: string, entries: CatalogueEntry[], context: Context): { found: Found[]; skipped: Skipped[] };
  /** Link once per section, not under every heading: for names that turn up in nearly every paragraph. */
  once?: 'section';
  /** `false` keeps links out of tables. */
  tables?: boolean;
  /** Sections this kind is never linked in. */
  skip?: string[];
  /** Cells that are always linked, whatever the text around them: a list's own number for each of its rows. */
  fixed?(section: ManualSection, block: Block): { slot: string; to: string }[];
}
