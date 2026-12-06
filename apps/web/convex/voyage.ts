// The embedding call: Voyage AI's REST API, with the key from the Convex environment (never the client).
import { EMBED_DIMENSIONS, EMBED_MODEL, EMBED_PRICE_PER_MTOK } from "./askConfig";

/** Voyage said to slow down (HTTP 429). */
export class RateLimitedError extends Error {}

export interface Embedded { vectors: number[][]; tokens: number; model: string }
/** Embed texts as documents (for the index) or as a query; injected so the logic can be tested without the API. */
export type EmbedCall = (texts: string[], inputType: "query" | "document") => Promise<Embedded>;

export const voyageEmbed: EmbedCall = async (texts, inputType) => {
  const apiKey = process.env.VOYAGE_API_KEY;
  if (!apiKey) throw new Error("VOYAGE_API_KEY is not set on this Convex deployment");
  const res = await fetch("https://api.voyageai.com/v1/embeddings", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ input: texts, model: EMBED_MODEL, input_type: inputType, output_dimension: EMBED_DIMENSIONS }),
  });
  if (res.status === 429) throw new RateLimitedError(`Voyage rate limit: ${(await res.text()).slice(0, 200)}`);
  if (!res.ok) throw new Error(`Voyage embeddings failed: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  const body = (await res.json()) as { data: { embedding: number[]; index: number }[]; model: string; usage: { total_tokens: number } };
  const vectors: number[][] = new Array(texts.length);
  for (const d of body.data) vectors[d.index] = d.embedding;
  if (vectors.some((x) => x?.length !== EMBED_DIMENSIONS)) throw new Error("Voyage returned an embedding of the wrong size");
  return { vectors, tokens: body.usage.total_tokens, model: body.model };
};

/** Cost at list price (the free allowance is ignored, so spend is never under-counted). */
export const embedCostUsd = (tokens: number): number => (tokens * EMBED_PRICE_PER_MTOK) / 1_000_000;
