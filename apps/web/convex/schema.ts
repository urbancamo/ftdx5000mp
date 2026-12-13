import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { EMBED_DIMENSIONS } from "./askConfig";

// The knowledge corpus, source-agnostic: Yaesu's publications today, community sources later (see packages/corpus).
// Attribution lives on the document; every chunk points to its document, so a search hit can always be cited.
// `collection` (a publication, a forum group, a site) lets search and Ask narrow to one collection. It is optional only so
// rows written before collections existed stay valid until `ingest:syncLibrary` replaces them.

export const sourceKind = v.union(v.literal("manual"), v.literal("groupsio"), v.literal("web"));
export const authority = v.union(v.literal("official"), v.literal("community"));
/** How far a community document can be relied on (corpus Document.reliability). */
export const reliability = v.object({ kind: v.string(), outcome: v.string(), agreeing: v.number(), caveats: v.array(v.string()) });
/** Who wrote a chunk and where, when that is not the document's own author and link (a forum post). */
export const chunkCite = v.object({ authorName: v.string(), url: v.string(), publishedAt: v.optional(v.string()) });
export const withdrawalKind = v.union(v.literal("document"), v.literal("author"));
/** The document to prefer where two differ (corpus Document.defersTo). */
export const defersTo = v.object({ title: v.string(), url: v.string() });

export default defineSchema({
  documents: defineTable({
    docId: v.string(), // corpus Document.id, e.g. "operating-manual/before-you-begin"
    source: sourceKind,
    authority,
    collection: v.optional(v.string()),
    title: v.string(),
    url: v.string(),
    /** The work the document is part of (Attribution.container), cited with it. */
    containerTitle: v.optional(v.string()),
    containerUrl: v.optional(v.string()),
    authorName: v.string(),
    authorUrl: v.optional(v.string()),
    /** The author's id in their source, by which they can be withdrawn. */
    authorId: v.optional(v.string()),
    reliability: v.optional(reliability),
    /** Manual sections a community document is about. */
    relatesTo: v.optional(v.array(v.string())),
    updatedAt: v.optional(v.string()),
    path: v.array(v.string()),
    pages: v.array(v.number()),
    defersTo: v.optional(defersTo),
    hash: v.string(), // of the source content, so an unchanged document is skipped on re-ingest
  })
    .index("by_docId", ["docId"])
    .index("by_authority", ["authority"]),

  // Which manual sections each community document is about (Document.relatesTo), to find them from the section.
  relations: defineTable({ sectionId: v.string(), documentId: v.id("documents") })
    .index("by_sectionId", ["sectionId"])
    .index("by_documentId", ["documentId"]),

  chunks: defineTable({
    documentId: v.id("documents"),
    chunkId: v.string(), // corpus Chunk.id
    source: sourceKind,
    authority,
    collection: v.optional(v.string()),
    heading: v.array(v.string()),
    text: v.string(),
    anchor: v.optional(v.string()),
    pages: v.array(v.number()),
    order: v.number(),
    cite: v.optional(chunkCite),
    authorId: v.optional(v.string()),
    /** A summary written by a model (Chunk.generated). */
    generated: v.optional(v.boolean()),
  })
    .index("by_documentId_and_order", ["documentId", "order"])
    .index("by_authorId", ["authorId"])
    .searchIndex("search_text", { searchField: "text", filterFields: ["source", "authority", "collection"] }),

  // One vector per chunk, kept apart from `chunks` so keyword search does not read them.
  embeddings: defineTable({
    chunk: v.id("chunks"),
    source: sourceKind,
    authority,
    collection: v.optional(v.string()),
    model: v.string(),
    embedding: v.array(v.float64()),
  })
    .index("by_chunk", ["chunk"])
    .vectorIndex("by_embedding", { vectorField: "embedding", dimensions: EMBED_DIMENSIONS, filterFields: ["source", "authority", "collection"] }),

  // Threads and authors withdrawn on request: never shown, and never loaded again.
  withdrawals: defineTable({ source: sourceKind, kind: withdrawalKind, key: v.string() })
    .index("by_source_and_kind_and_key", ["source", "kind", "key"]),

  // How far each scheduled source has been read: everything changed up to `since` is done. A thread that fails holds
  // the mark until it has been tried enough times.
  sourceState: defineTable({ source: sourceKind, since: v.string(), failing: v.optional(v.object({ key: v.string(), tries: v.number() })) })
    .index("by_source", ["source"]),

  // Spend outside Ask questions (indexing and ingest runs), so every paid call is recorded.
  usageLog: defineTable({ kind: v.union(v.literal("index_embeddings"), v.literal("ingest_triage"), v.literal("ingest_summary")), model: v.string(), items: v.number(), tokens: v.number(), costUsd: v.number() }),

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
    /** Tokens embedding the question (its cost is included in costUsd). */
    embedTokens: v.optional(v.number()),
    error: v.optional(v.string()),
  }),
});
