// Community sources in the corpus (source-agnostic): loading their documents, and withdrawing a thread or an author's
// words on request. Withdrawals are remembered, and `ingest.upsertDocument` applies them to everything loaded later.
import { v } from "convex/values";
import { internalAction, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Document } from "@ftdx5000/corpus";
import { deleteDocument, removeAuthor, toRows } from "./ingest";
import { sourceKind, withdrawalKind } from "./schema";

/** Chunks handled per withdrawal transaction; the rest follow in the next. */
const BATCH = 50;

/**
 * Load community documents, given as JSON (a corpus `Document[]`). Run `embeddings:embedMissing` afterwards.
 * Only community content may come this way: Yaesu's publications are loaded by `ingest:syncLibrary`.
 */
export const load = internalAction({
  args: { documents: v.string() },
  handler: async (ctx, { documents }): Promise<{ inserted: number; updated: number; unchanged: number; withdrawn: number }> => {
    const parsed = JSON.parse(documents) as Document[];
    if (parsed.some((d) => d.authority !== "community" || d.source === "manual")) throw new Error("Only community documents can be loaded here.");
    const counts = { inserted: 0, updated: 0, unchanged: 0, withdrawn: 0 };
    for (const d of parsed) counts[await ctx.runMutation(internal.ingest.upsertDocument, toRows(d))]++;
    return counts;
  },
});

/**
 * Withdraw a thread (`kind: "document"`, its document id) or everything one author wrote (`kind: "author"`, their id in
 * the source, such as "groupsio:123"): it leaves search and Ask at once and is not loaded again.
 * `npx convex run community:withdraw '{"source":"groupsio","kind":"author","key":"groupsio:123"}'`
 */
export const withdraw = internalMutation({
  args: { source: sourceKind, kind: withdrawalKind, key: v.string() },
  handler: async (ctx, { source, kind, key }): Promise<null> => {
    const known = await ctx.db.query("withdrawals").withIndex("by_source_and_kind_and_key", (q) => q.eq("source", source).eq("kind", kind).eq("key", key)).first();
    if (!known) await ctx.db.insert("withdrawals", { source, kind, key });
    if (kind === "document") {
      const doc = await ctx.db.query("documents").withIndex("by_docId", (q) => q.eq("docId", key)).unique();
      if (doc?.source === source) await deleteDocument(ctx, doc._id);
      return null;
    }
    const theirs = await ctx.db.query("chunks").withIndex("by_authorId", (q) => q.eq("authorId", key)).take(BATCH);
    for (const id of new Set(theirs.map((c) => c.documentId))) await removeAuthor(ctx, id, key);
    if (theirs.length === BATCH) await ctx.scheduler.runAfter(0, internal.community.withdraw, { source, kind, key });
    return null;
  },
});
