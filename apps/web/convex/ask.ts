import { v } from "convex/values";
import { action, internalMutation, internalQuery, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { anthropicCall } from "./anthropic";
import { buildRequest, parseAnswer, type AnswerSegment, type ModelCall, type Passage } from "./askCore";
import { MAX_QUESTION_CHARS, RETRIEVE_CHUNKS } from "./askConfig";
import { rateLimiter } from "./rateLimits";
import { searchChunks } from "./search";

/** A cited source as the client sees it (no passage text: the client links to the section). */
export interface AskSource { title: string; heading: string[]; url: string; anchor: string | null; pages: number[]; authorName: string; authority: "official" | "community" }
export type AskResult =
  | { kind: "answer"; status: "answered" | "refused" | "truncated"; segments: AnswerSegment[]; sources: AskSource[] }
  | { kind: "no_passages" }
  | { kind: "limited"; message: string }
  | { kind: "invalid"; message: string }
  | { kind: "error"; message: string };

const statusV = v.union(v.literal("answered"), v.literal("refused"), v.literal("truncated"), v.literal("no_passages"), v.literal("error"));

/** Passages for a question, from the keyword index. */
export const retrieve = internalQuery({
  args: { question: v.string() },
  handler: async (ctx, { question }): Promise<Passage[]> =>
    (await searchChunks(ctx, question, RETRIEVE_CHUNKS)).map(({ chunk, doc }) => ({
      chunkId: chunk.chunkId,
      title: doc.title,
      heading: chunk.heading,
      text: chunk.text,
      url: doc.url,
      anchor: chunk.anchor ?? null,
      pages: chunk.pages,
      authorName: doc.authorName,
      authority: doc.authority,
    })),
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
    model: v.optional(v.string()), inputTokens: v.number(), outputTokens: v.number(), costUsd: v.number(), error: v.optional(v.string()),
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
  handler: async (ctx, { question, sessionId }): Promise<AskResult> => answer(ctx, question, sessionId, anthropicCall),
});

/** The Ask flow with the model call passed in (tests pass a fake). */
export async function answer(ctx: ActionCtx, rawQuestion: string, sessionId: string, call: ModelCall): Promise<AskResult> {
  const question = rawQuestion.trim();
  if (question.length < 3) return { kind: "invalid", message: "Please type a question." };
  if (question.length > MAX_QUESTION_CHARS) return { kind: "invalid", message: `Please keep questions under ${MAX_QUESTION_CHARS} characters.` };
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(sessionId)) return { kind: "invalid", message: "Invalid session." };

  const admitted: { ok: true } | { ok: false; message: string } = await ctx.runMutation(internal.ask.admit, { sessionId });
  if (!admitted.ok) return { kind: "limited", message: admitted.message };

  const passages: Passage[] = await ctx.runQuery(internal.ask.retrieve, { question });
  const base = { sessionId, question, chunkIds: passages.map((p) => p.chunkId) };
  if (passages.length === 0) {
    await ctx.runMutation(internal.ask.record, { ...base, status: "no_passages", inputTokens: 0, outputTokens: 0, costUsd: 0 });
    return { kind: "no_passages" };
  }
  try {
    const result = parseAnswer(await call(buildRequest(question, passages)), passages);
    await ctx.runMutation(internal.ask.record, { ...base, status: result.status, ...result.usage });
    return {
      kind: "answer",
      status: result.status,
      segments: result.segments,
      sources: result.sources.map(({ title, heading, url, anchor, pages, authorName, authority }) => ({ title, heading, url, anchor, pages, authorName, authority })),
    };
  } catch (e) {
    const message = e instanceof Error ? e.message.slice(0, 300) : String(e);
    await ctx.runMutation(internal.ask.record, { ...base, status: "error", inputTokens: 0, outputTokens: 0, costUsd: 0, error: message });
    return { kind: "error", message: "Sorry, something went wrong answering that. Please try again." };
  }
}
