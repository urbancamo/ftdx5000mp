// Turn the full run's kept threads into corpus Documents: work/full/documents.json (ignored: members' words are never
// committed or deployed with the site). Usage: node src/documents.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { chunkDocument } from '@ftdx5000/corpus';
import { toDocument } from './document.ts';
import { WORK } from './fetch.ts';
import type { PilotResult } from './pilot.ts';

const results = JSON.parse(readFileSync(`${WORK}full/results.json`, 'utf8')) as Record<string, PilotResult>;
const documents = Object.values(results)
  .filter((r) => r.triage?.relevant && r.thread.posts.length)
  .map((r) => toDocument(r.thread, r.triage!, r.summary));
writeFileSync(`${WORK}full/documents.json`, JSON.stringify(documents));

const chunks = documents.flatMap((d) => chunkDocument(d));
const text = JSON.stringify(documents);
console.log(JSON.stringify({
  documents: documents.length, chunks: chunks.length, chunkChars: chunks.reduce((a, c) => a + c.text.length, 0),
  postChunksWithoutCite: chunks.filter((c) => c.anchor?.startsWith('msg-') && !c.cite).length,
  emailsRemoved: text.split('[email address removed]').length - 1, phonesRemoved: text.split('[phone number removed]').length - 1,
  emailsLeft: (text.match(/[\w.+-]+@[\w-]+\.\w+/g) ?? []).length,
}, null, 1));
