import { v } from "convex/values";
import { internalAction, internalMutation, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { chunkDocument, DRAWING, type Document } from "@ftdx5000/corpus";
import { LIBRARY } from "@ftdx5000/library";
import { partsDocument } from "@ftdx5000/library/parts";
import { PARTS_LISTS } from "@ftdx5000/library/parts-data";
import { authority, chunkCite, defersTo, reliability, sourceKind } from "./schema";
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
  authorId: v.optional(v.string()),
  reliability: v.optional(reliability),
  relatesTo: v.optional(v.array(v.string())),
  updatedAt: v.optional(v.string()),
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
  cite: v.optional(chunkCite),
  authorId: v.optional(v.string()),
  generated: v.optional(v.boolean()),
});

/** Delete a chunk and its vector. */
async function deleteChunk(ctx: MutationCtx, id: Id<"chunks">): Promise<void> {
  for await (const e of ctx.db.query("embeddings").withIndex("by_chunk", (q) => q.eq("chunk", id))) await ctx.db.delete(e._id);
  await ctx.db.delete(id);
}

/** Replace the record of which sections a document is about. */
async function relate(ctx: MutationCtx, documentId: Id<"documents">, sections: string[]): Promise<void> {
  for await (const r of ctx.db.query("relations").withIndex("by_documentId", (q) => q.eq("documentId", documentId))) await ctx.db.delete(r._id);
  for (const sectionId of new Set(sections)) await ctx.db.insert("relations", { sectionId, documentId });
}

export async function deleteDocument(ctx: MutationCtx, id: Id<"documents">): Promise<void> {
  await relate(ctx, id, []);
  for await (const c of ctx.db.query("chunks").withIndex("by_documentId_and_order", (q) => q.eq("documentId", id))) await deleteChunk(ctx, c._id);
  await ctx.db.delete(id);
}

/**
 * Take one author's words out of a stored document: their chunks, and those quoting nobody (a summary, which may repeat
 * them). A document they started is credited to whoever is left; one with nobody left is removed.
 */
export async function removeAuthor(ctx: MutationCtx, id: Id<"documents">, authorId: string): Promise<void> {
  const doc = await ctx.db.get("documents", id);
  if (!doc) return;
  const left = [];
  for await (const c of ctx.db.query("chunks").withIndex("by_documentId_and_order", (q) => q.eq("documentId", id))) {
    if (!c.cite || c.authorId === authorId) await deleteChunk(ctx, c._id);
    else left.push(c);
  }
  const next = left[0];
  if (!next) await deleteDocument(ctx, id);
  else if (doc.authorId === authorId) await ctx.db.patch("documents", id, { authorName: next.cite!.authorName, authorId: next.authorId, authorUrl: undefined });
}

/** A corpus document as the rows the corpus tables hold. */
export function toRows(d: Document & { pages?: number[] }) {
  const { container, author, title, url } = d.attribution;
  const chunks = chunkDocument(d);
  // A drawing-only heading among words was not always given a chunk. Such a document is stored with an older hash though
  // its content has not changed, so the headings go into the hash: it is reloaded once, and no other document is.
  const drawn = chunks.filter((c) => c.text.endsWith(`\n${DRAWING}`)).map((c) => c.anchor);
  const drawings = drawn.length && drawn.length < chunks.length ? drawn : undefined;
  return {
    doc: {
      docId: d.id,
      source: d.source,
      authority: d.authority,
      collection: d.collection!,
      title,
      url,
      ...(container ? { containerTitle: container.title, containerUrl: container.url } : {}),
      authorName: author.name,
      ...(author.url ? { authorUrl: author.url } : {}),
      ...(author.id ? { authorId: author.id } : {}),
      ...(d.reliability ? { reliability: d.reliability } : {}),
      ...(d.relatesTo ? { relatesTo: d.relatesTo } : {}),
      ...(d.attribution.updatedAt ? { updatedAt: d.attribution.updatedAt } : {}),
      path: d.path,
      pages: d.pages ?? [],
      ...(d.defersTo ? { defersTo: d.defersTo } : {}),
      // Keys that are undefined drop out of the JSON, so a document without them hashes as it always has.
      hash: contentHash({ blocks: d.blocks, attribution: d.attribution, collection: d.collection, defersTo: d.defersTo, reliability: d.reliability, relatesTo: d.relatesTo, drawings }),
    },
    chunks: chunks.map((c) => ({
      chunkId: c.id,
      heading: c.heading,
      text: c.text,
      ...(c.anchor ? { anchor: c.anchor } : {}),
      pages: c.pages ?? [],
      ...(c.cite ? { cite: { authorName: c.cite.author.name, url: c.cite.url, ...(c.cite.publishedAt ? { publishedAt: c.cite.publishedAt } : {}) } } : {}),
      ...(c.generated ? { generated: true } : {}),
      ...(c.cite?.author.id ? { authorId: c.cite.author.id } : {}),
    })),
  };
}

/** Insert or replace one document and its chunks. A document whose hash is unchanged is left alone. */
export const upsertDocument = internalMutation({
  args: { doc: docArg, chunks: v.array(chunkArg) },
  handler: async (ctx, { doc, chunks }): Promise<"unchanged" | "inserted" | "updated" | "withdrawn"> => {
    const withdrawn = async (kind: "document" | "author", key: string) =>
      !!(await ctx.db.query("withdrawals").withIndex("by_source_and_kind_and_key", (q) => q.eq("source", doc.source).eq("kind", kind).eq("key", key)).first());
    const existing = await ctx.db.query("documents").withIndex("by_docId", (q) => q.eq("docId", doc.docId)).unique();
    const drop = async () => {
      if (existing) await deleteDocument(ctx, existing._id);
      return "withdrawn" as const;
    };
    if (await withdrawn("document", doc.docId)) return drop();
    if (existing?.hash === doc.hash) return "unchanged";

    // Leave out what withdrawn authors wrote, as `removeAuthor` does to what is already stored.
    const gone = new Set<string>();
    for (const id of new Set([doc.authorId, ...chunks.map((c) => c.authorId)])) if (id && (await withdrawn("author", id))) gone.add(id);
    let row = doc;
    if (gone.size) {
      chunks = chunks.filter((c) => c.cite && !(c.authorId && gone.has(c.authorId)));
      const next = chunks[0];
      if (!next) return drop();
      if (doc.authorId && gone.has(doc.authorId)) row = { ...doc, authorName: next.cite!.authorName, authorId: next.authorId, authorUrl: undefined };
    }

    let documentId: Id<"documents">;
    if (existing) {
      documentId = existing._id;
      await ctx.db.replace("documents", documentId, row);
      for await (const c of ctx.db.query("chunks").withIndex("by_documentId_and_order", (q) => q.eq("documentId", existing._id))) {
        await deleteChunk(ctx, c._id);
      }
    } else {
      documentId = await ctx.db.insert("documents", row);
    }
    for (const [order, c] of chunks.entries()) {
      await ctx.db.insert("chunks", { ...c, documentId, order, source: row.source, authority: row.authority, collection: row.collection });
    }
    await relate(ctx, documentId, row.relatesTo ?? []);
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
      await deleteDocument(ctx, d._id);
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
      const result: "unchanged" | "inserted" | "updated" | "withdrawn" = await ctx.runMutation(internal.ingest.upsertDocument, toRows(section));
      if (result !== "withdrawn") counts[result]++;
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
