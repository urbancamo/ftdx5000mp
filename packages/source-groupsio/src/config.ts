// Settings for the groups.io source: the group, the models and their prices. Model ids are set here only.
export const GROUP = 'FTdx-5000';
export const GROUP_URL = `https://groups.io/g/${GROUP}`;
export const COLLECTION = 'groupsio-ftdx-5000';
export const CONTAINER = { title: 'FTdx-5000 group (groups.io)', url: GROUP_URL };

/** Triage: is a thread worth keeping, and what kind is it. High volume, so the low-cost model. */
export const TRIAGE_MODEL = 'claude-haiku-5-5';
/** Summaries with citations, for relevant threads only. */
export const SUMMARY_MODEL = 'claude-sonnet-5-5';

/** US dollars per million tokens (input, output), standard rates; Haiku 5.5's apply to prompts of 100K tokens or less. */
export const PRICE_PER_MTOK: Record<string, { input: number; output: number }> = {
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
  'claude-sonnet-5-5': { input: 2, output: 10 },
};

export const PILOT_TOPICS = 200;
