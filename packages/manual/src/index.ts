// The converted operating manual: one ManualSection per file in content/, reviewed by hand after conversion.
// `@ftdx5000/manual` bundles every section (for the index build and tests); the site imports `@ftdx5000/manual/outline`,
// which carries only the section list and loads each section's content when it is opened.
import { MANUAL } from './manual.generated.ts';
import { slugOf } from './toc.ts';
import type { ManualSection } from './types.ts';

export type { ManualSection, FigureSource, SectionInfo } from './types.ts';
export { MANUAL };
export { chapters, shortTitle, slugOf, type Chapter } from './toc.ts';

export function sectionBySlug(slug: string): ManualSection | undefined {
  return MANUAL.find((s) => slugOf(s) === slug);
}
