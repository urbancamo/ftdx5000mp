// The manual's section list, light enough to ship with every page; each section's content loads on demand.
import { LOADERS, OUTLINE } from './outline.generated.ts';
import { slugOf } from './toc.ts';
import type { ManualSection, SectionInfo } from './types.ts';

export type { ManualSection, SectionInfo } from './types.ts';
export { chapters, shortTitle, slugOf, type Chapter } from './toc.ts';
export { OUTLINE };

export const infoBySlug = (slug: string): SectionInfo | undefined => OUTLINE.find((s) => slugOf(s) === slug);

/** Load one section's full content (a separate chunk in the web build). */
export async function loadSection(slug: string): Promise<ManualSection | undefined> {
  const load = LOADERS[slug];
  return load ? ((await load()).default as unknown as ManualSection) : undefined;
}
