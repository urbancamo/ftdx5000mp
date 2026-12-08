// Write the kept threads' summaries again, from posts cleaned and credited by the current rules (thread.ts, recredit),
// through the Message Batches API. Triage is kept. Resumable: delete work/full/resummary.json to start another batch.
// The earlier results are kept as work/full/results.before-resummary.json. Then run documents.ts.
// Usage: node src/resummarise.ts
import Anthropic from '@anthropic-ai/sdk';
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { ApiMessage } from './client.ts';
import { secret } from './env.ts';
import { WORK } from './fetch.ts';
import { runBatch } from './full.ts';
import { usageOf } from './models.ts';
import type { PilotResult } from './pilot.ts';
import { parseSummary, summaryRequest, type LibraryPassage } from './summarise.ts';
import { recredit } from './thread.ts';

const DIR = `${WORK}full/`;
const OUT = `${DIR}results.json`;
const BEFORE = `${DIR}results.before-resummary.json`;
const STATE = `${DIR}resummary.json`;

const results = JSON.parse(readFileSync(OUT, 'utf8')) as Record<string, PilotResult>;
const { passages } = JSON.parse(readFileSync(`${DIR}state.json`, 'utf8')) as { passages: Record<string, LibraryPassage[]> };
const credited = recredit(readdirSync(`${WORK}topics`).flatMap((f) =>
  (JSON.parse(readFileSync(`${WORK}topics/${f}`, 'utf8')) as { messages: ApiMessage[] }).messages));
if (!existsSync(BEFORE)) copyFileSync(OUT, BEFORE);

const kept = Object.entries(results).filter(([, r]) => r.triage?.relevant && r.thread.posts.length);
for (const [, r] of kept) {
  const { thread, correct } = credited(r.thread);
  r.thread = thread;
  r.triage!.caveats = r.triage!.caveats.map(correct);
}
const wanted = kept.filter(([, r]) => r.thread.posts.length);

const state: { batch?: string } = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : {};
const answers = await runBatch(new Anthropic({ apiKey: secret('ftdx5000mp') }), state.batch,
  () => wanted.map(([id, r]) => ({ custom_id: id, params: summaryRequest(r.thread, passages[id] ?? []) })),
  (id) => { writeFileSync(STATE, JSON.stringify({ batch: id })); });

let done = 0, costUsd = 0;
const failed: string[] = [];
for (const [id, r] of wanted) {
  // A summary made from the old text is never kept: a thread whose request failed has none.
  delete r.summary;
  const m = answers.get(id);
  try {
    if (!m || typeof m === 'string') throw new Error(m ?? 'no result');
    r.summary = parseSummary(m, r.thread, passages[id] ?? []);
    const usage = usageOf(m, 'summary', { batch: true });
    r.usage.push(usage);
    costUsd += usage.costUsd;
    done++;
  } catch (e) { failed.push(`${id}: ${String(e)}`); }
}
writeFileSync(OUT, JSON.stringify(results, null, 1));
console.log(JSON.stringify({ wanted: wanted.length, summarised: done, failed, costUsd }, null, 1));
