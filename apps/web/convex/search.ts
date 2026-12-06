import { v } from "convex/values";
import { query } from "./_generated/server";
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
}

const MAX_RESULTS = 20;

/** Keyword search over the corpus. Every hit carries its document's attribution, so results can always be cited. */
export const search = query({
  args: { q: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, { q, limit }): Promise<SearchHit[]> => {
    const text = q.trim().slice(0, 200);
    if (text.length < 2) return [];
    const n = Math.max(1, Math.min(limit ?? 10, MAX_RESULTS));
    const chunks = await ctx.db.query("chunks").withSearchIndex("search_text", (s) => s.search("text", text)).take(n);
    const docs = new Map<Id<"documents">, Doc<"documents"> | null>();
    const hits: SearchHit[] = [];
    for (const c of chunks) {
      if (!docs.has(c.documentId)) docs.set(c.documentId, await ctx.db.get("documents", c.documentId));
      const d = docs.get(c.documentId);
      if (!d) continue;
      const body = c.text.slice(c.text.indexOf("\n") + 1);
      hits.push({
        chunkId: c.chunkId,
        docId: d.docId,
        title: d.title,
        url: d.url,
        anchor: c.anchor ?? null,
        heading: c.heading,
        pages: c.pages,
        snippet: body.length > 320 ? `${body.slice(0, 320)}…` : body,
        authorName: d.authorName,
        authority: d.authority,
        source: d.source,
      });
    }
    return hits;
  },
});
