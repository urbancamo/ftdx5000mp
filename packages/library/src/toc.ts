import type { SectionInfo } from './types.ts';

/** A chapter of a publication: the sections that share a top-level path, or a section that stands alone. */
export interface Chapter<S extends SectionInfo = SectionInfo> { title: string; sections: S[] }

/** The section's slug within its publication: its id without the `<publication>/` prefix. */
export const slugOf = (s: Pick<SectionInfo, 'id'>): string => s.id.slice(s.id.indexOf('/') + 1);

/** The section's title without the publication's name ("FTDX5000 Operating Manual — Split Operation" → "Split Operation"). */
export const shortTitle = (s: Pick<SectionInfo, 'attribution'>): string => {
  const t = s.attribution.title;
  const i = t.indexOf(' — ');
  return i < 0 ? t : t.slice(i + 3);
};

/** Sections grouped into chapters, in reading order. Consecutive sections with the same `path[0]` share a chapter. */
export function chapters<S extends SectionInfo>(sections: S[]): Chapter<S>[] {
  const out: Chapter<S>[] = [];
  for (const s of sections) {
    const title = s.path[0] ?? shortTitle(s);
    const last = out.at(-1);
    if (s.path[0] && last?.title === title) last.sections.push(s);
    else out.push({ title, sections: [s] });
  }
  return out;
}
