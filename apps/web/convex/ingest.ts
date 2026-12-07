import { v } from "convex/values";
import { internalAction, internalMutation, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { chunkDocument, type Document } from "@ftdx5000/corpus";
import { LIBRARY } from "@ftdx5000/library";
import { partsDocument } from "@ftdx5000/library/parts";
import { PARTS_LISTS } from "@ftdx5000/library/parts-data";
import { authority, defersTo, sourceKind } from "./schema";
import type { Id } from "./_generated/dataModel";

const docArg = v.object({
  docId: v.string(),
  source: sourceKind,
  authority,
  collection: v.string(),
  title: v.string(),
  url: v.string(),
  containerTitle: v.optional(v.string()),
  containerUrl: v.optional(v.string()),
  authorName: v.string(),
  authorUrl: v.optional(v.string()),
  path: v.array(v.string()),
  pages: v.array(v.number()),
  defersTo: v.optional(defersTo),
  hash: v.string(),
});
const chunkArg = v.object({
  chunkId: v.string(),
  heading: v.array(v.string()),
  text: v.string(),
  anchor: v.optional(v.string()),
  pages: v.array(v.number()),
});

/** Delete a chunk and its vector. */
async function deleteChunk(ctx: MutationCtx, id: Id<"chunks">): Promise<void> {
  for await (const e of ctx.db.query("embeddings").withIndex("by_chunk", (q) => q.eq("chunk", id))) await ctx.db.delete(e._id);
  await ctx.db.delete(id);
}

/** Insert or replace one document and its chunks. A document whose hash is unchanged is left alone. */
export const upsertDocument = internalMutation({
  args: { doc: docArg, chunks: v.array(chunkArg) },
  handler: async (ctx, { doc, chunks }): Promise<"unchanged" | "inserted" | "updated"> => {
    const existing = await ctx.db.query("documents").withIndex("by_docId", (q) => q.eq("docId", doc.docId)).unique();
    if (existing?.hash === doc.hash) return "unchanged";
    let documentId: Id<"documents">;
    if (existing) {
      documentId = existing._id;
      await ctx.db.replace("documents", documentId, doc);
      for await (const c of ctx.db.query("chunks").withIndex("by_documentId_and_order", (q) => q.eq("documentId", existing._id))) {
        await deleteChunk(ctx, c._id);
      }
    } else {
      documentId = await ctx.db.insert("documents", doc);
    }
    for (const [order, c] of chunks.entries()) {
      await ctx.db.insert("chunks", { ...c, documentId, order, source: doc.source, authority: doc.authority, collection: doc.collection });
    }
    return existing ? "updated" : "inserted";
  },
});

/** Delete up to `max` documents of a source that are no longer present (and their chunks); returns how many it deleted. */
export const removeMissing = internalMutation({
  args: { source: sourceKind, keep: v.array(v.string()), max: v.number() },
  handler: async (ctx, { source, keep, max }): Promise<number> => {
    const keepSet = new Set(keep);
    let removed = 0;
    for await (const d of ctx.db.query("documents")) {
      if (removed >= max) break;
      if (d.source !== source || keepSet.has(d.docId)) continue;
      for await (const c of ctx.db.query("chunks").withIndex("by_documentId_and_order", (q) => q.eq("documentId", d._id))) {
        await deleteChunk(ctx, c._id);
      }
      await ctx.db.delete(d._id);
      removed++;
    }
    return removed;
  },
});

/** FNV-1a over the JSON of a document: enough to detect a changed section. */
export function contentHash(value: unknown): string {
  const s = JSON.stringify(value);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

// Everything the library puts in the corpus: its sections, and each parts list as a document of its own.
const DOCUMENTS: (Document & { pages: number[] })[] = [...LIBRARY, ...PARTS_LISTS.map(partsDocument)];

/**
 * Load the bundled library (every publication) into the corpus tables, remove sections that are gone, then embed new
 * or changed chunks (in the background). Run after deploying new content: `npx convex run ingest:syncLibrary`.
 */
export const syncLibrary = internalAction({
  args: {},
  handler: async (ctx): Promise<{ inserted: number; updated: number; unchanged: number; removed: number }> => {
    const counts = { inserted: 0, updated: 0, unchanged: 0, removed: 0 };
    for (const section of DOCUMENTS) {
      const container = section.attribution.container;
      const result: "unchanged" | "inserted" | "updated" = await ctx.runMutation(internal.ingest.upsertDocument, {
        doc: {
          docId: section.id,
          source: section.source,
          authority: section.authority,
          collection: section.collection,
          title: section.attribution.title,
          url: section.attribution.url,
          ...(container ? { containerTitle: container.title, containerUrl: container.url } : {}),
          authorName: section.attribution.author.name,
          ...(section.attribution.author.url ? { authorUrl: section.attribution.author.url } : {}),
          path: section.path,
          pages: section.pages,
          ...(section.defersTo ? { defersTo: section.defersTo } : {}),
          hash: contentHash({ blocks: section.blocks, attribution: section.attribution, collection: section.collection, defersTo: section.defersTo }),
        },
        chunks: chunkDocument(section).map((c) => ({
          chunkId: c.id,
          heading: c.heading,
          text: c.text,
          ...(c.anchor ? { anchor: c.anchor } : {}),
          pages: c.pages ?? [],
        })),
      });
      counts[result]++;
    }
    // A few documents per mutation: each takes its chunks and their vectors with it.
    const keep = DOCUMENTS.map((s) => s.id);
    for (;;) {
      const n: number = await ctx.runMutation(internal.ingest.removeMissing, { source: "manual", keep, max: 5 });
      counts.removed += n;
      if (n < 5) break;
    }
    await ctx.scheduler.runAfter(0, internal.embeddings.embedMissing, {});
    return counts;
  },
});
