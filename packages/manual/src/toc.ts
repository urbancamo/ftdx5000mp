import type { SectionInfo } from './types.ts';

/** A chapter of the manual: the sections that share a top-level path, or a section that stands alone. */
export interface Chapter<S extends SectionInfo = SectionInfo> { title: string; sections: S[] }

/** The section's slug: its id without the `manual/` prefix. */
export const slugOf = (s: Pick<SectionInfo, 'id'>): string => s.id.replace(/^manual\//, '');

/** The section's title without the manual's name. */
export const shortTitle = (s: Pick<SectionInfo, 'attribution'>): string => s.attribution.title.replace(/^FTDX5000 Operating Manual — /, '');

/** The manual grouped into chapters, in reading order. Consecutive sections with the same `path[0]` share a chapter. */
export function chapters<S extends SectionInfo>(manual: S[]): Chapter<S>[] {
  const out: Chapter<S>[] = [];
  for (const s of manual) {
    const title = s.path[0] ?? shortTitle(s);
    const last = out.at(-1);
    if (s.path[0] && last?.title === title) last.sections.push(s);
    else out.push({ title, sections: [s] });
  }
  return out;
}
