// The library's section lists, light enough to ship with every page; each section's content loads on demand.
import { LOADERS, OUTLINE } from './outline.generated.ts';
import type { ManualSection, SectionInfo } from './types.ts';

export type { ManualSection, SectionInfo } from './types.ts';
export { PUBLICATIONS, publicationById, citationTitle, type Publication } from './publications.ts';
export { chapters, shortTitle, slugOf, type Chapter } from './toc.ts';
export { OUTLINE };

/** A publication's sections, in reading order. */
export const outlineOf = (publication: string): SectionInfo[] => OUTLINE.filter((s) => s.collection === publication);

export const infoById = (id: string): SectionInfo | undefined => OUTLINE.find((s) => s.id === id);

/** Load one section's full content (a separate chunk in the web build). */
export async function loadSection(id: string): Promise<ManualSection | undefined> {
  const load = LOADERS[id];
  return load ? ((await load()).default as unknown as ManualSection) : undefined;
}
