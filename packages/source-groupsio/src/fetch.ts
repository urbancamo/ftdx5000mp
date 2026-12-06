// Pilot fetch: every topic's metadata, then the messages of a sample spread evenly over the group's history, saved
// under work/ (ignored). Usage: node src/fetch.ts [count]
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { groupsio } from './client.ts';
import { PILOT_TOPICS } from './config.ts';
import { secret } from './env.ts';

export const WORK = fileURLToPath(new URL('../work/', import.meta.url));

/** `n` items spread evenly over a list (first and last included). */
export function spread<T>(items: T[], n: number): T[] {
  if (items.length <= n) return items;
  return Array.from({ length: n }, (_, i) => items[Math.round((i * (items.length - 1)) / (n - 1))]!);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const n = Number(process.argv[2] ?? PILOT_TOPICS);
  const api = groupsio(secret('ftdx5000mp-groupsio'));
  mkdirSync(`${WORK}topics`, { recursive: true });
  const topics = (await api.topics()).sort((a, b) => a.created.localeCompare(b.created));
  writeFileSync(`${WORK}all-topics.json`, JSON.stringify(topics, null, 1));
  console.log(`${topics.length} topics, ${topics[0]?.created.slice(0, 10)} to ${topics.at(-1)?.created.slice(0, 10)}`);
  const sample = spread(topics, n);
  let done = 0;
  for (const t of sample) {
    const file = `${WORK}topics/${t.id}.json`;
    if (!existsSync(file)) writeFileSync(file, JSON.stringify({ topic: t, messages: await api.topicMessages(t.id) }, null, 1));
    if (++done % 20 === 0) console.log(`fetched ${done}/${sample.length}`);
  }
  writeFileSync(`${WORK}sample.json`, JSON.stringify(sample.map((t) => t.id)));
  console.log(`sample of ${sample.length} saved`);
}
