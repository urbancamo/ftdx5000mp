// The link record, loaded only when a page needs it: each section's spans, and the entries they point at.
import type { RefEntry, SectionLinks } from '@ftdx5000/corpus';
import { ENTRIES_LOADER, LINK_LOADERS } from './links.generated.ts';

export async function loadSectionLinks(id: string): Promise<SectionLinks> {
  const load = LINK_LOADERS[id];
  return load ? ((await load()).default as SectionLinks) : {};
}

export async function loadRefEntries(): Promise<RefEntry[]> {
  return (await ENTRIES_LOADER()).default as RefEntry[];
}
