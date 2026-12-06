import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { ManualSection } from '@ftdx5000/manual';
import { CONTENT } from './pdf.ts';

export function loadSection(slug: string): ManualSection {
  return JSON.parse(readFileSync(join(CONTENT, `${slug}.json`), 'utf8')) as ManualSection;
}

export function sectionSlugs(): string[] {
  return readdirSync(CONTENT).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')).sort();
}
