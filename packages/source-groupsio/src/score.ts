// Score triage against the owner's labels (exported from the review page, which exports only threads the owner has
// accepted or changed). Usage: node src/score.ts <labels.json>
import { readFileSync } from 'node:fs';
import { WORK } from './fetch.ts';
import type { PilotResult } from './pilot.ts';

type Label = { keep?: 'keep' | 'drop'; kind?: string; outcome?: string; summary?: 'good' | 'wrong' | 'n/a'; note?: string };
export type Labels = Record<string, Label>;

export function score(labels: Labels, results: Record<string, PilotResult>) {
  const rows = Object.entries(labels).flatMap(([id, l]) => {
    const r = results[id];
    return r?.triage && l.keep ? [{ l, r, got: r.triage.relevant, want: l.keep === 'keep' }] : [];
  });
  // The owner need not review kept and dropped threads in proportion (dropped ones matter more), so each reviewed
  // thread stands for its share of all the threads triage put on the same side.
  const triaged = Object.values(results).filter((r) => r.triage);
  const weight = (side: boolean) => triaged.filter((r) => r.triage!.relevant === side).length / rows.filter((x) => x.got === side).length;
  const w = { true: weight(true), false: weight(false) };
  const total = (got: boolean, want: boolean) => rows.filter((x) => x.got === got && x.want === want).length * (rows.some((x) => x.got === got) ? w[`${got}`] : 0);
  const seen = (side: boolean) => rows.some((x) => x.got === side);
  const tp = total(true, true), fp = total(true, false), fn = total(false, true);
  const agreement = (field: 'kind' | 'outcome') => {
    const marked = rows.filter((x) => x.l[field]);
    return { right: marked.filter((x) => x.l[field] === x.r.triage![field]).length, of: marked.length };
  };
  return {
    labelled: rows.length,
    precision: seen(true) ? tp / (tp + fp) : undefined,
    // Recall needs both sides: without a dropped thread reviewed, nothing is known about what was missed.
    recall: seen(true) && seen(false) && tp + fn > 0 ? tp / (tp + fn) : undefined,
    kind: agreement('kind'),
    outcome: agreement('outcome'),
    summaries: { good: rows.filter((x) => x.l.summary === 'good').length, wrong: rows.filter((x) => x.l.summary === 'wrong').length },
    missed: rows.filter((x) => x.want && !x.got).map((x) => x.r.thread.subject),
    extra: rows.filter((x) => !x.want && x.got).map((x) => x.r.thread.subject),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const labels = JSON.parse(readFileSync(process.argv[2]!, 'utf8')) as Labels;
  const s = score(labels, JSON.parse(readFileSync(`${WORK}pilot.json`, 'utf8')) as Record<string, PilotResult>);
  const pct = (n: number | undefined) => (n === undefined || Number.isNaN(n) ? '—' : `${Math.round(100 * n)}%`);
  console.log(`labelled ${s.labelled}: precision ${pct(s.precision)}, recall ${pct(s.recall)}; kind ${pct(s.kind.right / s.kind.of)} of ${s.kind.of}; outcome ${pct(s.outcome.right / s.outcome.of)} of ${s.outcome.of}; summaries good ${s.summaries.good}, wrong ${s.summaries.wrong}`);
  if (s.missed.length) console.log(`kept by you, dropped by triage:\n  ${s.missed.join('\n  ')}`);
  if (s.extra.length) console.log(`dropped by you, kept by triage:\n  ${s.extra.join('\n  ')}`);
}
