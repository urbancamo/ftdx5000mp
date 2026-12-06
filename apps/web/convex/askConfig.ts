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

/** USD per million tokens, for recording cost. */
export const PRICE_PER_MTOK: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
};

/** Site-wide Claude spend allowed per day, in US cents. */
export const DAILY_BUDGET_CENTS = 500;
/** Questions per visitor session per hour, and across the whole site per hour. */
export const SESSION_QUESTIONS_PER_HOUR = 10;
export const SITE_QUESTIONS_PER_HOUR = 200;
