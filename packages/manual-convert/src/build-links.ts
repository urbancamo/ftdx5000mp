// Writes the link record and catalogue the site draws links from (packages/library/links), and reports what changed.
// Usage: node src/build-links.ts   (run after changing content, a category, a spelling or an exception)
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIBRARY } from '@ftdx5000/library';
import { EXCEPTIONS } from './links/exceptions.ts';
import { categoriesFor } from './links/categories.ts';
import { LINKED, buildLinks, generatedFiles } from './links/record.ts';

const root = fileURLToPath(new URL('../../library/', import.meta.url));
const read = (path: string) => (existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : '');

const build = buildLinks(LIBRARY, categoriesFor(LIBRARY), EXCEPTIONS);
const files = generatedFiles(build);
const before = read('links/report.txt').split('\n').filter(Boolean);

for (const publication of Object.keys(LINKED)) {
  const records = join(root, 'links', publication);
  if (!existsSync(records)) continue;
  for (const f of readdirSync(records)) if (!(`links/${publication}/${f}` in files)) rmSync(join(records, f));
}
for (const [path, text] of Object.entries(files)) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

const counts: Record<string, number> = {};
for (const span of Object.values(build.sections).flatMap((s) => Object.values(s).flat())) {
  const category = span.to.split('/')[0]!;
  counts[category] = (counts[category] ?? 0) + 1;
}
console.log(`links: ${JSON.stringify(counts)} in ${Object.keys(build.sections).length} sections`);
console.log(`left alone (${build.skipped.length}):`);
for (const line of build.skipped) console.log(`  ${line}`);
const added = build.report.filter((l) => !before.includes(l));
const removed = before.filter((l) => !build.report.includes(l));
console.log(`since the last run: ${added.length} added, ${removed.length} removed`);
if (before.length) for (const l of [...removed.map((l) => `- ${l}`), ...added.map((l) => `+ ${l}`)]) console.log(`  ${l}`);
