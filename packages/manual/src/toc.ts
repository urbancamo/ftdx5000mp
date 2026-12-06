import { MANUAL } from './manual.generated.ts';
import type { ManualSection } from './types.ts';

/** A chapter of the manual: the sections that share a top-level path, or a section that stands alone. */
export interface Chapter { title: string; sections: ManualSection[] }

/** The section's slug: its id without the `manual/` prefix. */
export const slugOf = (s: ManualSection): string => s.id.replace(/^manual\//, '');

export function sectionBySlug(slug: string): ManualSection | undefined {
  return MANUAL.find((s) => slugOf(s) === slug);
}

/** The manual grouped into chapters, in reading order. Consecutive sections with the same `path[0]` share a chapter. */
export function chapters(manual: ManualSection[] = MANUAL): Chapter[] {
  const out: Chapter[] = [];
  for (const s of manual) {
    const title = s.path[0] ?? s.attribution.title.replace(/^FTDX5000 Operating Manual — /, '');
    const last = out.at(-1);
    if (s.path[0] && last?.title === title) last.sections.push(s);
    else out.push({ title, sections: [s] });
  }
  return out;
}
