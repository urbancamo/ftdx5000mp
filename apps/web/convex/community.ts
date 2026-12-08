// Community sources in the corpus (source-agnostic): loading their documents, and withdrawing a thread or an author's
// words on request. Withdrawals are remembered, and `ingest.upsertDocument` applies them to everything loaded later.
import { v } from "convex/values";
import { internalAction, internalMutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Document } from "@ftdx5000/corpus";
import { deleteDocument, removeAuthor, toRows } from "./ingest";
import { sourceKind, withdrawalKind } from "./schema";
import { threadPath } from "./search";
import type { Doc } from "./_generated/dataModel";

/** The most of a member's post our pages show: the whole thread is read at its source. */
const EXCERPT_CHARS = 300;
/** More threads than the group has; the list is one page. */
const MAX_THREADS = 2000;

const entry = (d: Doc<"documents">) => ({
  docId: d.docId,
  path: threadPath(d.docId),
  title: d.title,
  authorName: d.authorName,
  url: d.url,
  containerTitle: d.containerTitle ?? null,
  containerUrl: d.containerUrl ?? null,
  updatedAt: d.updatedAt ?? null,
  reliability: d.reliability ?? null,
});
export type ThreadEntry = ReturnType<typeof entry>;

/** Every community thread, newest first. */
export const list = query({
  args: {},
  handler: async (ctx): Promise<ThreadEntry[]> => {
    const docs = await ctx.db.query("documents").withIndex("by_authority", (q) => q.eq("authority", "community")).take(MAX_THREADS);
    return docs.map(entry).sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
  },
});

/** The threads about one manual section. */
export const notesFor = query({
  args: { sectionId: v.string() },
  handler: async (ctx, { sectionId }): Promise<ThreadEntry[]> => {
    const about = await ctx.db.query("relations").withIndex("by_sectionId", (q) => q.eq("sectionId", sectionId)).take(50);
    const docs = await Promise.all(about.map((r) => ctx.db.get("documents", r.documentId)));
    return docs.flatMap((d) => (d ? [entry(d)] : []));
  },
});

const excerpt = (text: string) => (text.length <= EXCERPT_CHARS ? text : `${text.slice(0, EXCERPT_CHARS).replace(/\s+\S*$/, "")}…`);

export interface ThreadView extends ThreadEntry {
  /** Our summary, written by a model. */
  summary: string | null;
  posts: { heading: string; authorName: string; url: string; excerpt: string }[];
  relatesTo: string[];
}

/** One thread as its page shows it: our summary and a short excerpt of each post, each linked to its message. */
export const thread = query({
  args: { docId: v.string() },
  handler: async (ctx, { docId }): Promise<ThreadView | null> => {
    const d = await ctx.db.query("documents").withIndex("by_docId", (q) => q.eq("docId", docId)).unique();
    if (!d || d.authority !== "community") return null;
    const chunks = await ctx.db.query("chunks").withIndex("by_documentId_and_order", (q) => q.eq("documentId", d._id)).collect();
    // A summary's text starts with its heading path and its label; a post's with its heading path.
    const summary = chunks.filter((c) => c.generated).map((c) => c.text.split("\n").slice(2).join("\n")).join("\n");
    const posts = new Map<string, ThreadView["posts"][number]>();
    for (const c of chunks) {
      if (!c.cite || posts.has(c.cite.url)) continue;
      posts.set(c.cite.url, { heading: c.heading.at(-1)!, authorName: c.cite.authorName, url: c.cite.url, excerpt: excerpt(c.text.slice(c.text.indexOf("\n") + 1)) });
    }
    return { ...entry(d), summary: summary || null, posts: [...posts.values()], relatesTo: d.relatesTo ?? [] };
  },
});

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
