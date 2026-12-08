import { v } from "convex/values";
import { action, internalMutation, internalQuery, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { anthropicCall } from "./anthropic";
import type { Doc, Id } from "./_generated/dataModel";
import { blend, buildRequest, fuse, parseAnswer, type AnswerSegment, type ModelCall, type Passage } from "./askCore";
import { KEYWORD_CANDIDATES, MAX_QUESTION_CHARS, MIN_VECTOR_SCORE, RETRIEVE_CHUNKS, VECTOR_CANDIDATES } from "./askConfig";
import { embedCostUsd, voyageEmbed, type EmbedCall } from "./voyage";
import { rateLimiter } from "./rateLimits";
import { searchChunks } from "./search";

/** A cited source as the client sees it (no passage text: the client links to the section). */
export interface AskSource { title: string; heading: string[]; url: string; anchor: string | null; pages: number[]; authorName: string; authority: "official" | "community"; containerTitle: string | null; containerUrl: string | null }
export type AskResult =
  | { kind: "answer"; status: "answered" | "refused" | "truncated"; segments: AnswerSegment[]; sources: AskSource[] }
  | { kind: "no_passages" }
  | { kind: "limited"; message: string }
  | { kind: "invalid"; message: string }
  | { kind: "error"; message: string };

const statusV = v.union(v.literal("answered"), v.literal("refused"), v.literal("truncated"), v.literal("no_passages"), v.literal("error"));

function toPassage(chunk: Doc<"chunks">, doc: Doc<"documents">): Passage {
  return {
    chunkId: chunk.chunkId,
    title: doc.title,
    heading: chunk.heading,
    text: chunk.text,
    url: chunk.cite?.url ?? doc.url,
    anchor: chunk.cite ? null : (chunk.anchor ?? null),
    pages: chunk.pages,
    authorName: chunk.cite?.authorName ?? doc.authorName,
    authority: doc.authority,
    containerTitle: doc.containerTitle ?? null,
    containerUrl: doc.containerUrl ?? null,
    ...(doc.defersTo ? { defersTo: doc.defersTo } : {}),
    ...(chunk.cite?.publishedAt ? { publishedAt: chunk.cite.publishedAt } : {}),
    ...(doc.reliability ? { reliability: doc.reliability } : {}),
  };
}

const side = v.union(v.literal("official"), v.literal("community"));

/** Passages for a question from the keyword index, among official or community sources. Summaries are never sources. */
export const retrieve = internalQuery({
  args: { question: v.string(), authority: side },
  handler: async (ctx, { question, authority }): Promise<Passage[]> =>
    (await searchChunks(ctx, question, KEYWORD_CANDIDATES, { authority }))
      .filter(({ chunk }) => !chunk.generated)
      .map(({ chunk, doc }) => toPassage(chunk, doc)),
});

/** Passages for vector hits, in the order given (hits whose chunk has gone are dropped). */
export const hydrate = internalQuery({
  args: { ids: v.array(v.id("embeddings")) },
  handler: async (ctx, { ids }): Promise<Passage[]> => {
    const out: Passage[] = [];
    for (const id of ids) {
      const e = await ctx.db.get("embeddings", id);
      const chunk = e && (await ctx.db.get("chunks", e.chunk));
      const doc = chunk && (await ctx.db.get("documents", chunk.documentId));
      if (chunk && doc && !chunk.generated) out.push(toPassage(chunk, doc));
    }
    return out;
  },
});

/** Count one question against the session and site limits, and refuse if today's budget is spent. */
export const admit = internalMutation({
  args: { sessionId: v.string() },
  handler: async (ctx, { sessionId }): Promise<{ ok: true } | { ok: false; message: string }> => {
    const budget = await rateLimiter.check(ctx, "spendCents", { count: 1 });
    if (!budget.ok) return { ok: false, message: "The Ask feature has reached its daily limit. Please try again tomorrow, or use search." };
    const site = await rateLimiter.limit(ctx, "askSite");
    if (!site.ok) return { ok: false, message: "Lots of people are asking questions right now. Please try again in a few minutes." };
    const session = await rateLimiter.limit(ctx, "askSession", { key: sessionId });
    if (!session.ok) return { ok: false, message: `You have asked a lot of questions. Please try again in about ${Math.ceil((session.retryAfter ?? 60000) / 60000)} minutes.` };
    return { ok: true };
  },
});

/** Record a question and charge its cost to the daily budget (which may go into debt, so spend is never missed). */
export const record = internalMutation({
  args: {
    sessionId: v.string(), question: v.string(), chunkIds: v.array(v.string()), status: statusV,
    model: v.optional(v.string()), inputTokens: v.number(), outputTokens: v.number(), costUsd: v.number(),
    embedTokens: v.optional(v.number()), error: v.optional(v.string()),
  },
  handler: async (ctx, row): Promise<null> => {
    await ctx.db.insert("askLog", row);
    const cents = Math.ceil(row.costUsd * 100);
    if (cents > 0) await rateLimiter.limit(ctx, "spendCents", { count: cents, reserve: true });
    return null;
  },
});

/** Answer a question from the indexed sources, citing them. */
export const ask = action({
  args: { question: v.string(), sessionId: v.string() },
  handler: async (ctx, { question, sessionId }): Promise<AskResult> => answer(ctx, question, sessionId, { call: anthropicCall, embed: voyageEmbed }),
});

/**
 * Hybrid retrieval: vector search on the question's embedding plus keyword search, fused. Keyword search catches exact
 * tokens (menu numbers, control names); vectors catch questions worded differently from the manual. If embedding
 * fails, keyword results alone are used. Official and community sources are searched apart, so that the community's far
 * greater bulk cannot crowd Yaesu's text out, and then blended.
 */
async function retrievePassages(ctx: ActionCtx, question: string, embed: EmbedCall): Promise<{ passages: Passage[]; embedTokens: number }> {
  let vector: number[] | undefined;
  let embedTokens = 0;
  const failed = (err: unknown) => console.warn(`ask: vector retrieval failed, using keyword search only: ${err instanceof Error ? err.message : String(err)}`);
  try {
    const e = await embed([question], "query");
    embedTokens = e.tokens;
    vector = e.vectors[0]!;
  } catch (err) {
    failed(err);
  }
  const among = async (authority: "official" | "community", n: number): Promise<Passage[]> => {
    const keyword: Passage[] = await ctx.runQuery(internal.ask.retrieve, { question, authority });
    let semantic: Passage[] = [];
    if (vector) {
      try {
        const hits = await ctx.vectorSearch("embeddings", "by_embedding", { vector, limit: VECTOR_CANDIDATES, filter: (q) => q.eq("authority", authority) });
        const ids: Id<"embeddings">[] = hits.filter((h) => h._score >= MIN_VECTOR_SCORE).map((h) => h._id);
        semantic = await ctx.runQuery(internal.ask.hydrate, { ids });
      } catch (err) {
        failed(err);
      }
    }
    return fuse([semantic, keyword], n);
  };
  const official = await among("official", RETRIEVE_CHUNKS);
  const community = await among("community", KEYWORD_CANDIDATES);
  return { passages: blend(official, community, RETRIEVE_CHUNKS), embedTokens };
}

/** The Ask flow with the model and embedding calls passed in (tests pass fakes). */
export async function answer(ctx: ActionCtx, rawQuestion: string, sessionId: string, deps: { call: ModelCall; embed: EmbedCall }): Promise<AskResult> {
  const question = rawQuestion.trim();
  if (question.length < 3) return { kind: "invalid", message: "Please type a question." };
  if (question.length > MAX_QUESTION_CHARS) return { kind: "invalid", message: `Please keep questions under ${MAX_QUESTION_CHARS} characters.` };
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(sessionId)) return { kind: "invalid", message: "Invalid session." };

  const admitted: { ok: true } | { ok: false; message: string } = await ctx.runMutation(internal.ask.admit, { sessionId });
  if (!admitted.ok) return { kind: "limited", message: admitted.message };

  const { passages, embedTokens } = await retrievePassages(ctx, question, deps.embed);
  const embedCost = embedCostUsd(embedTokens);
  const base = { sessionId, question, chunkIds: passages.map((p) => p.chunkId), embedTokens };
  if (passages.length === 0) {
    await ctx.runMutation(internal.ask.record, { ...base, status: "no_passages", inputTokens: 0, outputTokens: 0, costUsd: embedCost });
    return { kind: "no_passages" };
  }
  try {
    const result = parseAnswer(await deps.call(buildRequest(question, passages)), passages);
    await ctx.runMutation(internal.ask.record, { ...base, status: result.status, ...result.usage, costUsd: result.usage.costUsd + embedCost });
    return {
      kind: "answer",
      status: result.status,
      segments: result.segments,
      sources: result.sources.map(({ title, heading, url, anchor, pages, authorName, authority, containerTitle, containerUrl }) => ({ title, heading, url, anchor, pages, authorName, authority, containerTitle, containerUrl })),
    };
  } catch (e) {
    const message = e instanceof Error ? e.message.slice(0, 300) : String(e);
    await ctx.runMutation(internal.ask.record, { ...base, status: "error", inputTokens: 0, outputTokens: 0, costUsd: embedCost, error: message });
    return { kind: "error", message: "Sorry, something went wrong answering that. Please try again." };
  }
}
