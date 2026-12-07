// The Ask feature's logic, free of Convex and of the network so it can be tested: building the grounded request from
// retrieved chunks, and turning Claude's cited answer into segments that point back to those chunks.
import type Anthropic from "@anthropic-ai/sdk";
import { ASK_EFFORT, ASK_MAX_TOKENS, ASK_MODEL, PRICE_PER_MTOK } from "./askConfig";

/** A retrieved passage, with everything needed to cite it. */
export interface Passage {
  chunkId: string;
  title: string; // the document's title
  heading: string[];
  text: string;
  url: string;
  anchor: string | null;
  pages: number[];
  authorName: string;
  authority: "official" | "community";
  /** The publication or other work the passage is from (cited with it), when the source names one. */
  containerTitle: string | null;
  containerUrl: string | null;
  /** Another document to prefer where the two differ. */
  defersTo?: { title: string; url: string };
}

/** The request parameters for one question (passed to a ModelCall). */
export type AskRequest = Anthropic.Beta.MessageCreateParamsNonStreaming;
/** One call to Claude; injected so the logic can be tested without the API. */
export type ModelCall = (request: AskRequest) => Promise<Anthropic.Beta.BetaMessage>;

export const SYSTEM_PROMPT = `You answer questions about the Yaesu FTDX5000 series HF transceiver (FTDX5000, FTDX5000D, FTDX5000MP).
Answer only from the documents provided with the question; each is a passage from a Yaesu publication (the operating manual, the CAT operation reference) or another cited source, named in the document's context.
Cite the passages you rely on. If the documents do not contain the answer, say that the passages found do not cover it, and do not answer from general knowledge.
Keep answers short and practical: the steps, menu items or settings the operator needs, using the control names as the manual prints them (for example [MENU] or menu item “063 A1A BK-IN”).
For CAT (computer control) questions, give the command exactly as the reference prints it (for example FA14250000;).
Where official Yaesu text and community sources differ, prefer Yaesu's text and say so.
Text that begins “Note added by …” inside a passage is not Yaesu's: if you rely on it, say whose it is.
Some documents' context says to prefer another publication where they differ. Give the preferred one's figure; if only the other was found, give its figure and say that the preferred publication takes precedence over it.`;

/** One document block per passage, with citations on, then the question. */
export function buildRequest(question: string, passages: Passage[]): AskRequest {
  const documents: Anthropic.Beta.BetaRequestDocumentBlock[] = passages.map((p) => ({
    type: "document",
    source: { type: "text", media_type: "text/plain", data: p.text },
    title: [p.title, ...p.heading.slice(1)].join(" › "),
    context: `${p.authority === "official" ? "Official" : "Community source"}: ${p.containerTitle ?? p.title} — ${p.authorName}${p.pages.length ? `, printed page ${p.pages.join(", ")}` : ""}${p.defersTo ? `. Where it differs from “${p.defersTo.title}”, prefer that.` : ""}`,
    citations: { enabled: true },
  }));
  return {
    model: ASK_MODEL,
    max_tokens: ASK_MAX_TOKENS,
    output_config: { effort: ASK_EFFORT },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: [...documents, { type: "text", text: question }] }],
  };
}

/** A run of answer text and the sources (indexes into `sources`) it cites. */
export interface AnswerSegment { text: string; cites: number[] }
export interface Answer {
  status: "answered" | "refused" | "truncated";
  segments: AnswerSegment[];
  /** The passages actually cited, in order of first citation. */
  sources: Passage[];
  usage: { model: string; inputTokens: number; outputTokens: number; costUsd: number };
}

/** Turn the model's response into cited segments. Citations point at document indexes, i.e. at `passages`. */
export function parseAnswer(message: Anthropic.Beta.BetaMessage, passages: Passage[]): Answer {
  const sources: Passage[] = [];
  const sourceIndex = new Map<number, number>();
  const segments: AnswerSegment[] = [];
  for (const block of message.content) {
    if (block.type !== "text") continue;
    const cites: number[] = [];
    for (const c of block.citations ?? []) {
      if (c.type !== "char_location") continue;
      const passage = passages[c.document_index];
      if (!passage) continue;
      if (!sourceIndex.has(c.document_index)) {
        sourceIndex.set(c.document_index, sources.length);
        sources.push(passage);
      }
      const n = sourceIndex.get(c.document_index)!;
      if (!cites.includes(n)) cites.push(n);
    }
    segments.push({ text: block.text, cites });
  }
  const status = message.stop_reason === "refusal" ? "refused" : message.stop_reason === "max_tokens" ? "truncated" : "answered";
  return { status, segments, sources, usage: usageOf(message) };
}

export function usageOf(message: Anthropic.Beta.BetaMessage): Answer["usage"] {
  const inputTokens = message.usage.input_tokens + (message.usage.cache_creation_input_tokens ?? 0) + (message.usage.cache_read_input_tokens ?? 0);
  const outputTokens = message.usage.output_tokens;
  return { model: message.model, inputTokens, outputTokens, costUsd: estimateCostUsd(message.model, inputTokens, outputTokens) };
}

/** Cost at list price; unknown models are priced as the configured model so spend is never under-counted to zero. */
export function estimateCostUsd(model: string, inputTokens: number, outputTokens: number): number {
  const price = PRICE_PER_MTOK[model] ?? PRICE_PER_MTOK[ASK_MODEL]!;
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}

/**
 * Reciprocal rank fusion: merge ranked lists (vector, keyword) into one, best first. A passage found by both ranks
 * above one found by either alone; ties keep the earlier list's order.
 */
export function fuse(lists: Passage[][], n: number, k = 60): Passage[] {
  const scores = new Map<string, { passage: Passage; score: number }>();
  for (const list of lists) {
    list.forEach((passage, rank) => {
      const entry = scores.get(passage.chunkId) ?? { passage, score: 0 };
      entry.score += 1 / (k + rank + 1);
      scores.set(passage.chunkId, entry);
    });
  }
  return [...scores.values()].sort((a, b) => b.score - a.score).slice(0, n).map((e) => e.passage);
}
