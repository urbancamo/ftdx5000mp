// The vector index: one embedding per chunk, from any source. `embedMissing` fills in chunks that have none (new or
// changed documents lose their vectors with their chunks), so it is safe to run at any time.
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { EMBED_BATCH, EMBED_BATCH_CHARS, EMBED_MAX_RETRIES, EMBED_RETRY_MS } from "./askConfig";
import { authority, sourceKind } from "./schema";
import { embedCostUsd, RateLimitedError, voyageEmbed, type EmbedCall } from "./voyage";

const missingChunk = v.object({ chunk: v.id("chunks"), text: v.string(), source: sourceKind, authority, collection: v.optional(v.string()) });

/** One page of chunks, keeping those without a vector. */
export const missingPage = internalQuery({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const page = await ctx.db.query("chunks").paginate(paginationOpts);
    const missing = [];
    for (const c of page.page) {
      const has = await ctx.db.query("embeddings").withIndex("by_chunk", (q) => q.eq("chunk", c._id)).first();
      if (!has) missing.push({ chunk: c._id, text: c.text, source: c.source, authority: c.authority, ...(c.collection ? { collection: c.collection } : {}) });
    }
    return { missing, continueCursor: page.continueCursor, isDone: page.isDone };
  },
});

/** Store vectors; skips chunks deleted or embedded meanwhile. */
export const store = internalMutation({
  args: { model: v.string(), items: v.array(v.object({ chunk: v.id("chunks"), source: sourceKind, authority, collection: v.optional(v.string()), embedding: v.array(v.float64()) })) },
  handler: async (ctx, { model, items }): Promise<number> => {
    let stored = 0;
    for (const item of items) {
      if (!(await ctx.db.get("chunks", item.chunk))) continue;
      if (await ctx.db.query("embeddings").withIndex("by_chunk", (q) => q.eq("chunk", item.chunk)).first()) continue;
      await ctx.db.insert("embeddings", { ...item, model });
      stored++;
    }
    return stored;
  },
});

export const logUsage = internalMutation({
  args: { model: v.string(), items: v.number(), tokens: v.number(), costUsd: v.number() },
  handler: async (ctx, row): Promise<null> => {
    await ctx.db.insert("usageLog", { kind: "index_embeddings", ...row });
    return null;
  },
});

export interface EmbedRun { embedded: number; tokens: number; costUsd: number; skipped?: string; continuesAt?: string }

/**
 * Embed every chunk that has no vector: `npx convex run embeddings:embedMissing`. If Voyage rate-limits the run, what
 * is done is kept and the job schedules itself to carry on (up to EMBED_MAX_RETRIES times in a row).
 */
export const embedMissing = internalAction({
  args: { retry: v.optional(v.number()) },
  handler: async (ctx, { retry = 0 }): Promise<EmbedRun> => {
    if (!process.env.VOYAGE_API_KEY) {
      console.warn("embedMissing: VOYAGE_API_KEY is not set; the vector index was not updated");
      return { embedded: 0, tokens: 0, costUsd: 0, skipped: "VOYAGE_API_KEY is not set" };
    }
    const run = await indexEmbeddings(ctx, voyageEmbed);
    if (run.continuesAt === undefined) return run;
    if (retry >= EMBED_MAX_RETRIES) {
      console.error(`embedMissing: still rate-limited after ${retry} retries; giving up (run it again later)`);
      return { ...run, continuesAt: undefined, skipped: "rate-limited" };
    }
    await ctx.scheduler.runAfter(EMBED_RETRY_MS, internal.embeddings.embedMissing, { retry: run.embedded > 0 ? 0 : retry + 1 });
    console.log(`embedMissing: ${run.embedded} embedded, rate-limited; continuing at ${run.continuesAt}`);
    return run;
  },
});

/**
 * The indexing loop with the embedding call passed in (tests pass a fake). Stops at a rate limit and reports when to
 * continue (`continuesAt`); everything embedded so far is stored.
 */
export async function indexEmbeddings(ctx: ActionCtx, embed: EmbedCall): Promise<EmbedRun> {
  let embedded = 0, tokens = 0, model = "";
  let limited = false;
  let pending: { chunk: typeof missingChunk.type }[] = [];
  let pendingChars = 0;
  const flush = async () => {
    if (pending.length === 0) return;
    pendingChars = 0;
    const batch = pending.map((p) => p.chunk);
    pending = [];
    const result = await embed(batch.map((c) => c.text), "document");
    tokens += result.tokens;
    model = result.model;
    embedded += await ctx.runMutation(internal.embeddings.store, {
      model: result.model,
      items: batch.map((c, i) => ({ chunk: c.chunk, source: c.source, authority: c.authority, ...(c.collection ? { collection: c.collection } : {}), embedding: result.vectors[i]! })),
    });
  };
  let cursor: string | null = null;
  for (;;) {
    const page: { missing: (typeof missingChunk.type)[]; continueCursor: string; isDone: boolean } =
      await ctx.runQuery(internal.embeddings.missingPage, { paginationOpts: { cursor, numItems: 100 } });
    try {
      for (const chunk of page.missing) {
        if (pending.length && pendingChars + chunk.text.length > EMBED_BATCH_CHARS) await flush();
        pending.push({ chunk });
        pendingChars += chunk.text.length;
        if (pending.length >= EMBED_BATCH) await flush();
      }
      if (page.isDone) await flush();
    } catch (e) {
      if (!(e instanceof RateLimitedError)) throw e;
      limited = true;
    }
    if (limited || page.isDone) break;
    cursor = page.continueCursor;
  }
  const costUsd = embedCostUsd(tokens);
  if (tokens > 0) await ctx.runMutation(internal.embeddings.logUsage, { model, items: embedded, tokens, costUsd });
  return { embedded, tokens, costUsd, ...(limited ? { continuesAt: new Date(Date.now() + EMBED_RETRY_MS).toISOString() } : {}) };
}

/**
 * Diagnostic for tuning MIN_VECTOR_SCORE: the top vector hits for each question, with scores. Embeds the questions
 * (a few tokens each) but does not call Claude. `npx convex run embeddings:probe '{"questions":["…"]}'`
 */
export const probe = internalAction({
  args: { questions: v.array(v.string()), limit: v.optional(v.number()) },
  handler: async (ctx, { questions, limit = 5 }): Promise<{ question: string; hits: { score: number; heading: string }[] }[]> => {
    const e = await voyageEmbed(questions.slice(0, 20), "query");
    await ctx.runMutation(internal.embeddings.logUsage, { model: e.model, items: 0, tokens: e.tokens, costUsd: embedCostUsd(e.tokens) });
    const out = [];
    for (const [i, question] of questions.slice(0, 20).entries()) {
      const hits = await ctx.vectorSearch("embeddings", "by_embedding", { vector: e.vectors[i]!, limit });
      const passages = await ctx.runQuery(internal.ask.hydrate, { ids: hits.map((h) => h._id) });
      out.push({ question, hits: hits.map((h, j) => ({ score: Math.round(h._score * 1000) / 1000, heading: passages[j]?.heading.join(" › ") ?? "?" })) });
    }
    return out;
  },
});
