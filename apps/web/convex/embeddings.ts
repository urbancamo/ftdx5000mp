// The vector index: one embedding per chunk, from any source. `embedMissing` fills in chunks that have none (new or
// changed documents lose their vectors with their chunks), so it is safe to run at any time.
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { EMBED_BATCH } from "./askConfig";
import { authority, sourceKind } from "./schema";
import { embedCostUsd, voyageEmbed, type EmbedCall } from "./voyage";

const missingChunk = v.object({ chunk: v.id("chunks"), text: v.string(), source: sourceKind, authority });

/** One page of chunks, keeping those without a vector. */
export const missingPage = internalQuery({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const page = await ctx.db.query("chunks").paginate(paginationOpts);
    const missing = [];
    for (const c of page.page) {
      const has = await ctx.db.query("embeddings").withIndex("by_chunk", (q) => q.eq("chunk", c._id)).first();
      if (!has) missing.push({ chunk: c._id, text: c.text, source: c.source, authority: c.authority });
    }
    return { missing, continueCursor: page.continueCursor, isDone: page.isDone };
  },
});

/** Store vectors; skips chunks deleted or embedded meanwhile. */
export const store = internalMutation({
  args: { model: v.string(), items: v.array(v.object({ chunk: v.id("chunks"), source: sourceKind, authority, embedding: v.array(v.float64()) })) },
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

export interface EmbedRun { embedded: number; tokens: number; costUsd: number; skipped?: string }

/** Embed every chunk that has no vector: `npx convex run embeddings:embedMissing`. */
export const embedMissing = internalAction({
  args: {},
  handler: async (ctx): Promise<EmbedRun> => {
    if (!process.env.VOYAGE_API_KEY) {
      console.warn("embedMissing: VOYAGE_API_KEY is not set; the vector index was not updated");
      return { embedded: 0, tokens: 0, costUsd: 0, skipped: "VOYAGE_API_KEY is not set" };
    }
    return await indexEmbeddings(ctx, voyageEmbed);
  },
});

/** The indexing loop with the embedding call passed in (tests pass a fake). */
export async function indexEmbeddings(ctx: ActionCtx, embed: EmbedCall): Promise<EmbedRun> {
  let embedded = 0, tokens = 0, model = "";
  let pending: { chunk: typeof missingChunk.type }[] = [];
  const flush = async () => {
    if (pending.length === 0) return;
    const batch = pending.map((p) => p.chunk);
    pending = [];
    const result = await embed(batch.map((c) => c.text), "document");
    tokens += result.tokens;
    model = result.model;
    embedded += await ctx.runMutation(internal.embeddings.store, {
      model: result.model,
      items: batch.map((c, i) => ({ chunk: c.chunk, source: c.source, authority: c.authority, embedding: result.vectors[i]! })),
    });
  };
  let cursor: string | null = null;
  for (;;) {
    const page: { missing: (typeof missingChunk.type)[]; continueCursor: string; isDone: boolean } =
      await ctx.runQuery(internal.embeddings.missingPage, { paginationOpts: { cursor, numItems: 100 } });
    for (const chunk of page.missing) {
      pending.push({ chunk });
      if (pending.length >= EMBED_BATCH) await flush();
    }
    if (page.isDone) break;
    cursor = page.continueCursor;
  }
  await flush();
  const costUsd = embedCostUsd(tokens);
  if (tokens > 0) await ctx.runMutation(internal.embeddings.logUsage, { model, items: embedded, tokens, costUsd });
  return { embedded, tokens, costUsd };
}
