import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// The knowledge corpus, source-agnostic: the manual today, community sources later (see packages/corpus).
// Attribution lives on the document; every chunk points to its document, so a search hit can always be cited.

export const sourceKind = v.union(v.literal("manual"), v.literal("groupsio"), v.literal("web"));
export const authority = v.union(v.literal("official"), v.literal("community"));

export default defineSchema({
  documents: defineTable({
    docId: v.string(), // corpus Document.id, e.g. "manual/before-you-begin"
    source: sourceKind,
    authority,
    title: v.string(),
    url: v.string(),
    authorName: v.string(),
    authorUrl: v.optional(v.string()),
    path: v.array(v.string()),
    pages: v.array(v.number()),
    hash: v.string(), // of the source content, so an unchanged document is skipped on re-ingest
  }).index("by_docId", ["docId"]),

  chunks: defineTable({
    documentId: v.id("documents"),
    chunkId: v.string(), // corpus Chunk.id
    source: sourceKind,
    authority,
    heading: v.array(v.string()),
    text: v.string(),
    anchor: v.optional(v.string()),
    pages: v.array(v.number()),
    order: v.number(),
  })
    .index("by_documentId_and_order", ["documentId", "order"])
    .searchIndex("search_text", { searchField: "text", filterFields: ["source", "authority"] }),

  // One row per Ask question: what was asked, which passages were sent, and what it cost.
  askLog: defineTable({
    sessionId: v.string(),
    question: v.string(),
    chunkIds: v.array(v.string()),
    status: v.union(v.literal("answered"), v.literal("refused"), v.literal("truncated"), v.literal("no_passages"), v.literal("error")),
    model: v.optional(v.string()),
    inputTokens: v.number(),
    outputTokens: v.number(),
    costUsd: v.number(),
    error: v.optional(v.string()),
  }),
});
