// The converted operating manual: one ManualSection per file in content/, reviewed by hand after conversion.
export type { ManualSection, FigureSource } from './types.ts';
export { MANUAL } from './manual.generated.ts';
export { chapters, sectionBySlug, slugOf, type Chapter } from './toc.ts';
