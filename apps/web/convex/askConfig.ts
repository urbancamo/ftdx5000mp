// Every setting for the Ask feature, in one place.

/** The model that answers questions. Change it here only. */
export const ASK_MODEL = "claude-opus-5-5";
/** Q&A over a few retrieved passages: low effort keeps answers quick and cheap. */
export const ASK_EFFORT = "low" as const;
/** Cap on the answer (thinking included). */
export const ASK_MAX_TOKENS = 8000;
/** Longest question accepted. */
export const MAX_QUESTION_CHARS = 500;
/** Passages retrieved per question. */
export const RETRIEVE_CHUNKS = 8;

/** Of those, how many community posts may take while there is official text to fill the rest. */
export const COMMUNITY_SLOTS = 3;

/** USD per million tokens, for recording cost. */
export const PRICE_PER_MTOK: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
};

/** Site-wide Claude spend allowed per day, in US cents. */
export const DAILY_BUDGET_CENTS = 500;
/** Questions per visitor session per hour, and across the whole site per hour. */
export const SESSION_QUESTIONS_PER_HOUR = 10;
export const SITE_QUESTIONS_PER_HOUR = 200;

/** Claude spend allowed per day for the scheduled ingest of community sources, apart from Ask's. US cents. */
export const INGEST_BUDGET_CENTS = 50;

// Embeddings (Voyage AI) for the vector index and for questions.
/** Embedding model; changing it means re-embedding everything (delete the `embeddings` rows, run `embeddings:embedMissing`). */
export const EMBED_MODEL = "voyage-4";
/** Must match the vector index in schema.ts. */
export const EMBED_DIMENSIONS = 1024;
export const EMBED_PRICE_PER_MTOK = 0.06;
/** Chunks per embedding request (Voyage allows 1,000 inputs and 320K tokens for voyage-4). */
export const EMBED_BATCH = 64;
/** And at most this much text per request: ~8K tokens, under the 10K tokens/minute an account without billing gets. */
export const EMBED_BATCH_CHARS = 24_000;
/** When Voyage rate-limits indexing, carry on after this long (ms), at most this many times in a row. */
export const EMBED_RETRY_MS = 65_000;
export const EMBED_MAX_RETRIES = 30;
/** Candidates taken from each retriever before fusing them into RETRIEVE_CHUNKS passages. */
export const VECTOR_CANDIDATES = 16;
export const KEYWORD_CANDIDATES = 16;
/**
 * Vector hits scoring below this (cosine similarity) are treated as unrelated. Calibrated 2026-12-06 with
 * `embeddings:probe` (voyage-4): manual questions scored 0.34–0.71 at the top hit, off-topic ones 0.15–0.30.
 * Re-check when the model or the corpus changes.
 */
export const MIN_VECTOR_SCORE = 0.32;
