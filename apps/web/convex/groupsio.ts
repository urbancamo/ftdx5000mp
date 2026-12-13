// The daily groups.io sync: every topic with a message newer than the last run is fetched, cleaned, triaged, summarised
// and loaded as a community document, by the same code as the backfill (packages/source-groupsio). Spend is capped by
// its own daily budget. Withdrawn threads are not fetched, and withdrawn members' words are not sent to Claude.
import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { chunkDocument } from "@ftdx5000/corpus";
import { LIBRARY } from "@ftdx5000/library";
import { groupsio, type ApiTopic } from "@ftdx5000/source-groupsio/client";
import { memberCallsigns } from "@ftdx5000/source-groupsio/clean";
import { COLLECTION, GROUP } from "@ftdx5000/source-groupsio/config";
import { toDocument } from "@ftdx5000/source-groupsio/document";
import { anthropicCall, type ModelCall, type Usage } from "@ftdx5000/source-groupsio/models";
import { relevantPassages, summarise, type Summary } from "@ftdx5000/source-groupsio/summarise";
import { toThread, type Thread } from "@ftdx5000/source-groupsio/thread";
import { triage } from "@ftdx5000/source-groupsio/triage";
import { toRows } from "./ingest";
import { rateLimiter } from "./rateLimits";

/** Topics taken in one run; a run that leaves some schedules the next (an action may run for ten minutes). */
export const TOPICS_PER_RUN = 10;
/** A topic that fails this many runs in a row is passed over, so it cannot hold up the rest. */
export const MAX_TOPIC_TRIES = 3;

const docId = (topicId: number) => `groupsio/${GROUP}/${topicId}`;
const memberId = (userId: number) => `groupsio:${userId}`;

const SECTIONS = LIBRARY.map((s) => ({ id: s.id, title: s.attribution.title }));
const passagesFrom = (ids: string[]) => ids.slice(0, 3).flatMap((id) => {
  const s = LIBRARY.find((x) => x.id === id);
  return s ? [{ id: s.id, title: s.attribution.title, url: s.attribution.url, chunks: chunkDocument(s) }] : [];
});

export interface SyncDeps {
  api: Pick<ReturnType<typeof groupsio>, "topics" | "topicMessages">;
  call: ModelCall;
}

export interface SyncRun { changed: number; added: number; updated: number; dropped: number; remaining: number; costUsd: number; stopped?: string; skipped?: string }

/** Where to read from: the saved mark, else the newest thread stored (the backfill), else now. */
export const state = internalQuery({
  args: {},
  handler: async (ctx): Promise<{ since: string; failing?: { key: string; tries: number } }> => {
    const saved = await ctx.db.query("sourceState").withIndex("by_source", (q) => q.eq("source", "groupsio")).unique();
    if (saved) return { since: saved.since, ...(saved.failing ? { failing: saved.failing } : {}) };
    const stored = await ctx.db.query("documents").withIndex("by_authority", (q) => q.eq("authority", "community")).collect();
    const newest = stored.filter((d) => d.source === "groupsio").map((d) => Date.parse(d.updatedAt ?? "")).filter(Number.isFinite);
    // With nothing stored the whole archive would count as new: that is the backfill's job, not this one's.
    return { since: new Date(newest.length ? Math.max(...newest) : Date.now()).toISOString() };
  },
});

export const saveState = internalMutation({
  args: { since: v.string(), failing: v.optional(v.object({ key: v.string(), tries: v.number() })) },
  handler: async (ctx, row): Promise<null> => {
    const saved = await ctx.db.query("sourceState").withIndex("by_source", (q) => q.eq("source", "groupsio")).unique();
    const next = { source: "groupsio" as const, ...row };
    if (saved) await ctx.db.replace("sourceState", saved._id, next);
    else await ctx.db.insert("sourceState", next);
    return null;
  },
});

/** What is already known about a topic and the members who wrote in it. */
export const known = internalQuery({
  args: { docId: v.string(), authorIds: v.array(v.string()) },
  handler: async (ctx, args): Promise<{ stored: boolean; withdrawnThread: boolean; withdrawn: string[]; names: { id: string; name: string }[] }> => {
    const isWithdrawn = async (kind: "document" | "author", key: string) =>
      !!(await ctx.db.query("withdrawals").withIndex("by_source_and_kind_and_key", (q) => q.eq("source", "groupsio").eq("kind", kind).eq("key", key)).first());
    const withdrawn: string[] = [], names: { id: string; name: string }[] = [];
    for (const id of args.authorIds) {
      if (await isWithdrawn("author", id)) withdrawn.push(id);
      const chunk = await ctx.db.query("chunks").withIndex("by_authorId", (q) => q.eq("authorId", id)).first();
      if (chunk?.cite) names.push({ id, name: chunk.cite.authorName });
    }
    const stored = !!(await ctx.db.query("documents").withIndex("by_docId", (q) => q.eq("docId", args.docId)).unique());
    return { stored, withdrawnThread: await isWithdrawn("document", args.docId), withdrawn, names };
  },
});

export const record = internalMutation({
  args: { kind: v.union(v.literal("ingest_triage"), v.literal("ingest_summary")), model: v.string(), tokens: v.number(), costUsd: v.number() },
  handler: async (ctx, row): Promise<null> => {
    await ctx.db.insert("usageLog", { ...row, items: 1 });
    const cents = Math.ceil(row.costUsd * 100);
    if (cents > 0) await rateLimiter.limit(ctx, "ingestCents", { count: cents, reserve: true });
    return null;
  },
});

export const budgetLeft = internalQuery({
  args: {},
  handler: async (ctx): Promise<boolean> => (await rateLimiter.check(ctx, "ingestCents", { count: 1 })).ok,
});

/** Fetch, judge and load one topic. */
async function takeTopic(ctx: ActionCtx, deps: SyncDeps, topic: ApiTopic): Promise<{ result: "added" | "updated" | "dropped"; costUsd: number }> {
  let costUsd = 0;
  const spent = async (usage: Usage) => {
    costUsd += usage.costUsd;
    await ctx.runMutation(internal.groupsio.record, { kind: usage.purpose === "triage" ? "ingest_triage" : "ingest_summary", model: usage.model, tokens: usage.inputTokens + usage.outputTokens, costUsd: usage.costUsd });
  };
  const id = docId(topic.id);
  const before = await ctx.runQuery(internal.groupsio.known, { docId: id, authorIds: [] });
  if (before.withdrawnThread) return { result: "dropped", costUsd };

  const all = toThread(topic, await deps.api.topicMessages(topic.id));
  const authorIds = [...new Set(all.posts.flatMap((p) => (p.userId ? [memberId(p.userId)] : [])))];
  const members = await ctx.runQuery(internal.groupsio.known, { docId: id, authorIds });
  // A member already on the site keeps the credit they have there, which was settled over all their messages.
  const names = new Map(members.names.map((n) => [n.id, n.name]));
  const callsigns = memberCallsigns(all.posts.flatMap((p) => (p.userId ? [{ userId: p.userId, callsign: p.callsign }] : [])));
  const thread: Thread = {
    ...all,
    posts: all.posts
      .filter((p) => !(p.userId && members.withdrawn.includes(memberId(p.userId))))
      .map((p) => {
        const name = p.userId ? names.get(memberId(p.userId)) : undefined;
        return name ? { ...p, author: name, callsign: null } : { ...p, callsign: (p.userId && callsigns.get(p.userId)) || null };
      }),
  };
  if (!thread.posts.length) return { result: "dropped", costUsd };

  const judged = await triage(deps.call, thread, SECTIONS);
  await spent(judged.usage);
  // A thread already kept stays: a later "thanks" or a stray post must not take it off the site or leave it stale.
  if (!judged.triage.relevant && !members.stored) return { result: "dropped", costUsd };

  let summary: Summary | undefined;
  try {
    const written = await summarise(deps.call, thread, relevantPassages(thread, passagesFrom(judged.triage.relatesTo)));
    await spent(written.usage);
    summary = written.summary;
  } catch (e) {
    // A refusal leaves the members' posts without a summary; anything else is tried again next run.
    if (!String(e).includes("refusal")) throw e;
  }
  const loaded = await ctx.runMutation(internal.ingest.upsertDocument, toRows({ ...toDocument(thread, judged.triage, summary), collection: COLLECTION }));
  return { result: loaded === "inserted" ? "added" : loaded === "withdrawn" ? "dropped" : "updated", costUsd };
}

/** The sync with groups.io and Claude passed in (tests pass fakes). Takes up to `max` changed topics, oldest first. */
export async function syncTopics(ctx: ActionCtx, deps: SyncDeps, max = TOPICS_PER_RUN): Promise<SyncRun> {
  let { since, failing } = await ctx.runQuery(internal.groupsio.state, {});
  const changed = (await deps.api.topics())
    .filter((t) => Date.parse(t.updated) > Date.parse(since))
    .sort((a, b) => Date.parse(a.updated) - Date.parse(b.updated));
  const run: SyncRun = { changed: changed.length, added: 0, updated: 0, dropped: 0, remaining: changed.length, costUsd: 0 };
  // Save the starting mark, so it does not move when this run adds threads.
  await ctx.runMutation(internal.groupsio.saveState, { since, ...(failing ? { failing } : {}) });
  for (const topic of changed.slice(0, max)) {
    if (!(await ctx.runQuery(internal.groupsio.budgetLeft, {}))) {
      run.stopped = "today's ingest budget is spent";
      break;
    }
    try {
      const { result, costUsd } = await takeTopic(ctx, deps, topic);
      run[result]++;
      run.costUsd += costUsd;
    } catch (e) {
      const key = String(topic.id);
      const tries = failing?.key === key ? failing.tries + 1 : 1;
      console.error(`groups.io sync: topic ${key} failed (${tries} of ${MAX_TOPIC_TRIES}): ${e}`);
      if (tries < MAX_TOPIC_TRIES) {
        await ctx.runMutation(internal.groupsio.saveState, { since, failing: { key, tries } });
        run.stopped = `topic ${key}: ${e}`;
        break;
      }
    }
    since = topic.updated;
    failing = undefined;
    run.remaining--;
    await ctx.runMutation(internal.groupsio.saveState, { since });
  }
  return run;
}

/** The scheduled job: `npx convex run groupsio:sync` runs it by hand. */
export const sync = internalAction({
  args: {},
  handler: async (ctx): Promise<SyncRun> => {
    const key = process.env.GROUPSIO_API_KEY, anthropic = process.env.ANTHROPIC_API_KEY;
    if (!key || !anthropic) {
      return { changed: 0, added: 0, updated: 0, dropped: 0, remaining: 0, costUsd: 0, skipped: `${key ? "ANTHROPIC_API_KEY" : "GROUPSIO_API_KEY"} is not set` };
    }
    const run = await syncTopics(ctx, { api: groupsio(key), call: anthropicCall(anthropic) });
    if (run.added + run.updated) await ctx.scheduler.runAfter(0, internal.embeddings.embedMissing, {});
    if (run.remaining && !run.stopped) await ctx.scheduler.runAfter(0, internal.groupsio.sync, {});
    console.log(`groups.io sync: ${JSON.stringify(run)}`);
    return run;
  },
});
