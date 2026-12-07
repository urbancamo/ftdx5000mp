import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";

export interface SearchHit {
  chunkId: string;
  docId: string;
  title: string;
  url: string;
  anchor: string | null;
  heading: string[];
  pages: number[];
  snippet: string;
  authorName: string;
  authority: "official" | "community";
  source: "manual" | "groupsio" | "web";
  collection: string | null;
  containerTitle: string | null;
  containerUrl: string | null;
  /** Another document to prefer where the two differ. */
  defersTo?: { title: string; url: string };
}

const MAX_RESULTS = 20;

/** Full-text search over chunk text, each chunk paired with its document (hits without a document are dropped). */
export async function searchChunks(ctx: QueryCtx, q: string, n: number, collection?: string): Promise<{ chunk: Doc<"chunks">; doc: Doc<"documents"> }[]> {
  const chunks = await ctx.db
    .query("chunks")
    .withSearchIndex("search_text", (s) => (collection ? s.search("text", q).eq("collection", collection) : s.search("text", q)))
    .take(n);
  const docs = new Map<Id<"documents">, Doc<"documents"> | null>();
  const out: { chunk: Doc<"chunks">; doc: Doc<"documents"> }[] = [];
  for (const chunk of chunks) {
    if (!docs.has(chunk.documentId)) docs.set(chunk.documentId, await ctx.db.get("documents", chunk.documentId));
    const doc = docs.get(chunk.documentId);
    if (doc) out.push({ chunk, doc });
  }
  return out;
}

/**
 * Keyword search over the corpus, optionally within one collection (a publication). Every hit carries its document's
 * attribution, so results can always be cited.
 */
export const search = query({
  args: { q: v.string(), limit: v.optional(v.number()), collection: v.optional(v.string()) },
  handler: async (ctx, { q, limit, collection }): Promise<SearchHit[]> => {
    const text = q.trim().slice(0, 200);
    if (text.length < 2) return [];
    const n = Math.max(1, Math.min(limit ?? 10, MAX_RESULTS));
    return (await searchChunks(ctx, text, n, collection)).map(({ chunk: c, doc: d }) => {
      const body = c.text.slice(c.text.indexOf("\n") + 1);
      return {
        chunkId: c.chunkId,
        docId: d.docId,
        title: d.title,
        // A chunk quoting one post is credited to its writer and linked to it, not to the thread and its starter.
        url: c.cite?.url ?? d.url,
        anchor: c.cite ? null : (c.anchor ?? null),
        heading: c.heading,
        pages: c.pages,
        snippet: body.length > 320 ? `${body.slice(0, 320)}…` : body,
        authorName: c.cite?.authorName ?? d.authorName,
        authority: d.authority,
        source: d.source,
        collection: d.collection ?? null,
        containerTitle: d.containerTitle ?? null,
        containerUrl: d.containerUrl ?? null,
        ...(d.defersTo ? { defersTo: d.defersTo } : {}),
      };
    });
  },
});
