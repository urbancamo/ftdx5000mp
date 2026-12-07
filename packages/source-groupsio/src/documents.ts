// Turn the full run's kept threads into corpus Documents: work/full/documents.json (ignored: members' words are never
// committed or deployed with the site). Usage: node src/documents.ts
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chunkDocument } from '@ftdx5000/corpus';
import type { ApiMessage } from './client.ts';
import { toDocument } from './document.ts';
import { WORK } from './fetch.ts';
import type { PilotResult } from './pilot.ts';
import { batches } from './upload.ts';

const results = JSON.parse(readFileSync(`${WORK}full/results.json`, 'utf8')) as Record<string, PilotResult>;
// The full run did not record who wrote each post by id: take it from the downloaded messages.
const userIds = new Map(readdirSync(`${WORK}topics`).flatMap((f) =>
  (JSON.parse(readFileSync(`${WORK}topics/${f}`, 'utf8')) as { messages: ApiMessage[] }).messages.map((m) => [m.msg_num, m.user_id] as const)));
const documents = Object.values(results)
  .filter((r) => r.triage?.relevant && r.thread.posts.length)
  .map((r) => toDocument({ ...r.thread, posts: r.thread.posts.map((p) => ({ ...p, userId: userIds.get(p.msgNum) })) }, r.triage!, r.summary));
writeFileSync(`${WORK}full/documents.json`, JSON.stringify(documents));

const chunks = documents.flatMap((d) => chunkDocument(d));
const text = JSON.stringify(documents);
console.log(JSON.stringify({
  documents: documents.length, chunks: chunks.length, chunkChars: chunks.reduce((a, c) => a + c.text.length, 0),
  postChunksWithoutCite: chunks.filter((c) => c.anchor?.startsWith('msg-') && !c.cite).length,
  emailsRemoved: text.split('[email address removed]').length - 1, phonesRemoved: text.split('[phone number removed]').length - 1,
  postsWithoutId: documents.flatMap((d) => d.blocks).filter((b) => b.type === 'quote' && !b.cite?.author.id).length,
  batches: batches(documents).length, largestBytes: Math.max(...documents.map((d) => Buffer.byteLength(JSON.stringify(d)))),
  emailsLeft: (text.match(/[\w.+-]+@[\w-]+\.\w+/g) ?? []).length,
}, null, 1));
