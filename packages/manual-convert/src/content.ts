import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { ManualSection } from '@ftdx5000/library';
import { CONTENT_ROOT } from './pdf.ts';

export const contentDir = (publication: string): string => join(CONTENT_ROOT, publication);

export function loadSection(publication: string, slug: string): ManualSection {
  return JSON.parse(readFileSync(join(contentDir(publication), `${slug}.json`), 'utf8')) as ManualSection;
}

/** The converted sections of a publication, by file name. */
export function sectionSlugs(publication: string): string[] {
  const dir = contentDir(publication);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')).sort();
}
