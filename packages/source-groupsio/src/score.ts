// Score triage against the owner's labels (exported from the review page).
// Usage: node src/score.ts <labels.json>
import { readFileSync } from 'node:fs';
import { WORK } from './fetch.ts';
import type { PilotResult } from './pilot.ts';

type Label = { keep?: 'keep' | 'drop'; kind?: string; outcome?: string; summary?: 'good' | 'wrong' | 'n/a'; note?: string };

const labels = JSON.parse(readFileSync(process.argv[2]!, 'utf8')) as Record<string, Label>;
const results = JSON.parse(readFileSync(`${WORK}pilot.json`, 'utf8')) as Record<string, PilotResult>;
let tp = 0, fp = 0, fn = 0, tn = 0, kindOk = 0, kindN = 0, outOk = 0, outN = 0;
const summaries = { good: 0, wrong: 0 };
const missed: string[] = [], extra: string[] = [];
for (const [id, l] of Object.entries(labels)) {
  const r = results[id];
  if (!r?.triage || !l.keep) continue;
  const want = l.keep === 'keep', got = r.triage.relevant;
  if (want && got) tp++; else if (!want && got) { fp++; extra.push(r.thread.subject); } else if (want) { fn++; missed.push(r.thread.subject); } else tn++;
  if (l.kind) { kindN++; if (l.kind === r.triage.kind) kindOk++; }
  if (l.outcome) { outN++; if (l.outcome === r.triage.outcome) outOk++; }
  if (l.summary === 'good' || l.summary === 'wrong') summaries[l.summary]++;
}
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '—');
console.log(`labelled ${tp + fp + fn + tn}: precision ${pct(tp, tp + fp)}, recall ${pct(tp, tp + fn)}; kind ${pct(kindOk, kindN)} of ${kindN}; outcome ${pct(outOk, outN)} of ${outN}; summaries good ${summaries.good}, wrong ${summaries.wrong}`);
if (missed.length) console.log(`kept by you, dropped by triage:\n  ${missed.join('\n  ')}`);
if (extra.length) console.log(`dropped by you, kept by triage:\n  ${extra.join('\n  ')}`);
