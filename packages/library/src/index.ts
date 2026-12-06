// The library: Yaesu's publications converted to structured sections, reviewed by hand after conversion.
// `@ftdx5000/library` bundles every section of every publication (for the index build and tests); the site imports
// `@ftdx5000/library/outline`, which carries only the section lists and loads each section's content when it is opened.
import { LIBRARY } from './library.generated.ts';
import type { ManualSection } from './types.ts';

export type { ManualSection, FigureSource, SectionInfo } from './types.ts';
export { LIBRARY };
export { PUBLICATIONS, publicationById, citationTitle, type Publication } from './publications.ts';
export { chapters, shortTitle, slugOf, type Chapter } from './toc.ts';

/** A publication's sections, in reading order. */
export const sectionsOf = (publication: string): ManualSection[] => LIBRARY.filter((s) => s.collection === publication);

export const sectionById = (id: string): ManualSection | undefined => LIBRARY.find((s) => s.id === id);
