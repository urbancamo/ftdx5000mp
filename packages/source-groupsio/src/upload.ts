// Load work/full/documents.json into a Convex deployment and index it. THIS SENDS MEMBERS' POSTS to Convex and, for the
// vector index, to Voyage AI: run it only once the group's conditions allow. The deployment is the one `npx convex`
// picks from apps/web (the dev deployment, or whatever CONVEX_DEPLOY_KEY names).
// Usage: node src/upload.ts --send
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WORK } from './fetch.ts';

/** The documents as JSON arrays of at most `maxChars`, so each fits on a command line. */
export function batches(documents: unknown[], maxChars = 100_000): string[] {
  const out: string[] = [];
  let pending: string[] = [], size = 2;
  for (const json of documents.map((d) => JSON.stringify(d))) {
    if (pending.length && size + json.length + 1 > maxChars) {
      out.push(`[${pending.join(',')}]`);
      pending = [];
      size = 2;
    }
    pending.push(json);
    size += json.length + 1;
  }
  if (pending.length) out.push(`[${pending.join(',')}]`);
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const documents = JSON.parse(readFileSync(`${WORK}full/documents.json`, 'utf8')) as unknown[];
  const all = batches(documents);
  if (!process.argv.includes('--send')) {
    console.log(`${documents.length} documents in ${all.length} batches. Nothing sent: add --send to upload them.`);
    process.exit(0);
  }
  const web = fileURLToPath(new URL('../../../apps/web/', import.meta.url));
  const run = (...args: string[]) => execFileSync('npx', ['convex', 'run', ...args], { cwd: web, encoding: 'utf8' }).trim();
  for (const [i, batch] of all.entries()) console.log(`${i + 1}/${all.length}`, run('community:load', JSON.stringify({ documents: batch })));
  console.log(run('embeddings:embedMissing'));
}
