// The full run over the whole archive, through the Message Batches API (half price): fetch every topic, triage them
// all in one batch, then summarise the relevant ones in a second batch with only the most relevant manual passages.
// Resumable: state (batch ids) and results live in work/full/. Usage: node src/full.ts
import Anthropic from '@anthropic-ai/sdk';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chunkDocument } from '@ftdx5000/corpus';
import { LIBRARY } from '@ftdx5000/library';
import { groupsio, type ApiMessage, type ApiTopic } from './client.ts';
import { secret } from './env.ts';
import { WORK } from './fetch.ts';
import { usageOf } from './models.ts';
import type { PilotResult } from './pilot.ts';
import { parseSummary, relevantPassages, summaryRequest, type LibraryPassage } from './summarise.ts';
import { toThread, type Thread } from './thread.ts';
import { parseTriage, triageRequest, type SectionRef } from './triage.ts';

const DIR = `${WORK}full/`;
const STATE = `${DIR}state.json`;
const OUT = `${DIR}results.json`;
type State = { triageBatch?: string; summaryBatch?: string; passages?: Record<string, LibraryPassage[]> };

const SECTIONS: SectionRef[] = LIBRARY.map((s) => ({ id: s.id, title: s.attribution.title }));
const CHUNKED = new Map(LIBRARY.map((s) => [s.id, { id: s.id, title: s.attribution.title, url: s.attribution.url, chunks: chunkDocument(s) }]));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchAll(): Promise<Thread[]> {
  const api = groupsio(secret('ftdx5000mp-groupsio'));
  mkdirSync(`${WORK}topics`, { recursive: true });
  const topics = await api.topics();
  writeFileSync(`${WORK}all-topics.json`, JSON.stringify(topics, null, 1));
  const threads: Thread[] = [];
  for (const [i, t] of topics.entries()) {
    const file = `${WORK}topics/${t.id}.json`;
    // Refetch a topic only if it has changed since it was saved.
    let saved = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { topic: ApiTopic; messages: ApiMessage[] }) : undefined;
    if (!saved || saved.topic.updated !== t.updated) {
      saved = { topic: t, messages: await api.topicMessages(t.id) };
      writeFileSync(file, JSON.stringify(saved, null, 1));
    }
    threads.push(toThread(saved.topic, saved.messages));
    if ((i + 1) % 100 === 0) console.log(`topics ${i + 1}/${topics.length}`);
  }
  return threads.filter((t) => t.posts.length);
}

export async function runBatch(client: Anthropic, id: string | undefined, make: () => Anthropic.Messages.BatchCreateParams.Request[], remember: (id: string) => void) {
  if (!id) {
    const requests = make();
    const b = await client.messages.batches.create({ requests });
    id = b.id;
    remember(id);
    console.log(`batch ${id}: ${requests.length} requests`);
  }
  for (;;) {
    const b = await client.messages.batches.retrieve(id);
    if (b.processing_status === 'ended') { console.log(`batch ${id} ended: ${JSON.stringify(b.request_counts)}`); break; }
    console.log(`batch ${id}: ${b.request_counts.processing} processing, ${b.request_counts.succeeded} done`);
    await sleep(60_000);
  }
  const out = new Map<string, Anthropic.Message | string>();
  for await (const r of await client.messages.batches.results(id)) {
    out.set(r.custom_id, r.result.type === 'succeeded' ? r.result.message : `${r.result.type}${r.result.type === 'errored' ? `: ${JSON.stringify(r.result.error)}` : ''}`);
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(DIR, { recursive: true });
  const state: State = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : {};
  const save = () => writeFileSync(STATE, JSON.stringify(state, null, 1));
  const client = new Anthropic({ apiKey: secret('ftdx5000mp') });

  const threads = await fetchAll();
  console.log(`${threads.length} threads with posts`);
  const byId = new Map(threads.map((t) => [String(t.topicId), t]));
  const results: Record<string, PilotResult> = Object.fromEntries(threads.map((t) => [t.topicId, { thread: t, usage: [] }]));

  const triaged = await runBatch(client, state.triageBatch,
    () => threads.map((t) => ({ custom_id: String(t.topicId), params: triageRequest(t, SECTIONS) })),
    (id) => { state.triageBatch = id; save(); });
  for (const [id, m] of triaged) {
    const r = results[id]!;
    if (typeof m === 'string') { r.error = m; continue; }
    try { r.triage = parseTriage(m, Number(id)); r.usage.push(usageOf(m, 'triage', { batch: true })); } catch (e) { r.error = String(e); }
  }
  writeFileSync(OUT, JSON.stringify(results, null, 1));

  const relevant = Object.values(results).filter((r) => r.triage?.relevant);
  state.passages ??= Object.fromEntries(relevant.map((r) => [r.thread.topicId, relevantPassages(r.thread, r.triage!.relatesTo.slice(0, 3).flatMap((x) => CHUNKED.get(x) ?? []))]));
  save();
  const summarised = await runBatch(client, state.summaryBatch,
    () => relevant.map((r) => ({ custom_id: String(r.thread.topicId), params: summaryRequest(r.thread, state.passages![r.thread.topicId] ?? []) })),
    (id) => { state.summaryBatch = id; save(); });
  for (const [id, m] of summarised) {
    const r = results[id]!;
    if (typeof m === 'string') { r.error = m; continue; }
    try { r.summary = parseSummary(m, byId.get(id)!, state.passages[id] ?? []); r.usage.push(usageOf(m, 'summary', { batch: true })); } catch (e) { r.error = String(e); }
  }
  writeFileSync(OUT, JSON.stringify(results, null, 1));

  const all = Object.values(results);
  const cost = (p: string) => all.flatMap((r) => r.usage).filter((u) => u.purpose === p).reduce((a, u) => a + u.costUsd, 0);
  console.log(JSON.stringify({
    threads: all.length, relevant: relevant.length, summarised: all.filter((r) => r.summary).length, errors: all.filter((r) => r.error).length,
    costUsd: { triage: cost('triage'), summary: cost('summary') },
  }, null, 1));
}
