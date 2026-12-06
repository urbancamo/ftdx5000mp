// Pilot run: triage every sampled thread, summarise the relevant ones, record cost. Resumable: results are saved
// after each thread in work/pilot.json. Usage: node src/pilot.ts [--limit N]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { blockText } from '@ftdx5000/corpus';
import { LIBRARY } from '@ftdx5000/library';
import type { ApiMessage, ApiTopic } from './client.ts';
import { secret } from './env.ts';
import { WORK } from './fetch.ts';
import { anthropicCall, type Usage } from './models.ts';
import { summarise, type LibraryPassage, type Summary } from './summarise.ts';
import { toThread, type Thread } from './thread.ts';
import { triage, type SectionRef, type Triage } from './triage.ts';

export interface PilotResult { thread: Thread; triage?: Triage; summary?: Summary; usage: Usage[]; error?: string }

const OUT = `${WORK}pilot.json`;
const SECTIONS: SectionRef[] = LIBRARY.map((s) => ({ id: s.id, title: s.attribution.title }));
const MAX_SECTION_CHARS = 8000;

function passage(id: string): LibraryPassage | undefined {
  const s = LIBRARY.find((x) => x.id === id);
  if (!s) return undefined;
  const text = s.blocks.map((b) => blockText(b)).join('\n');
  return { id, title: s.attribution.title, url: s.attribution.url, text: text.length > MAX_SECTION_CHARS ? `${text.slice(0, MAX_SECTION_CHARS)} […]` : text };
}

const count = (xs: string[]) => xs.reduce<Record<string, number>>((a, x) => ({ ...a, [x]: (a[x] ?? 0) + 1 }), {});

async function pool<T>(items: T[], n: number, f: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await f(items[i++]!); }));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const limit = process.argv.includes('--limit') ? Number(process.argv[process.argv.indexOf('--limit') + 1]) : Infinity;
  const call = anthropicCall(secret('ftdx5000mp'));
  const ids = (JSON.parse(readFileSync(`${WORK}sample.json`, 'utf8')) as number[]).slice(0, limit);
  const results: Record<number, PilotResult> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
  const save = () => writeFileSync(OUT, JSON.stringify(results, null, 1));
  let done = 0;
  await pool(ids, 4, async (id) => {
    if (results[id]?.triage && (results[id]!.summary || !results[id]!.triage!.relevant)) { done++; return; }
    const { topic, messages } = JSON.parse(readFileSync(`${WORK}topics/${id}.json`, 'utf8')) as { topic: ApiTopic; messages: ApiMessage[] };
    const r: PilotResult = { thread: toThread(topic, messages), usage: [] };
    try {
      if (r.thread.posts.length) {
        const t = await triage(call, r.thread, SECTIONS);
        r.triage = t.triage; r.usage.push(t.usage);
        if (t.triage.relevant) {
          const lib = t.triage.relatesTo.slice(0, 3).flatMap((x) => passage(x) ?? []);
          const s = await summarise(call, r.thread, lib);
          r.summary = s.summary; r.usage.push(s.usage);
        }
      }
    } catch (e) {
      r.error = String(e);
    }
    results[id] = r;
    save();
    if (++done % 10 === 0) console.log(`${done}/${ids.length}`);
  });
  const all = Object.values(results);
  const cost = (p: string) => all.flatMap((r) => r.usage).filter((u) => u.purpose === p).reduce((a, u) => a + u.costUsd, 0);
  const tokens = all.flatMap((r) => r.usage).reduce((a, u) => ({ in: a.in + u.inputTokens, out: a.out + u.outputTokens }), { in: 0, out: 0 });
  const relevant = all.filter((r) => r.triage?.relevant);
  console.log(JSON.stringify({
    threads: all.length, relevant: relevant.length, errors: all.filter((r) => r.error).length,
    kinds: count(all.map((r) => r.triage?.kind ?? 'none')),
    keptKinds: count(relevant.map((r) => r.triage!.kind)),
    outcomes: count(relevant.map((r) => r.triage!.outcome)),
    uncitedShare: relevant.reduce((a, r) => a + (r.summary?.uncitedChars ?? 0), 0) / Math.max(1, relevant.reduce((a, r) => a + (r.summary?.totalChars ?? 0), 0)),
    tokens, costUsd: { triage: cost('triage'), summary: cost('summary') },
  }, null, 1));
}
