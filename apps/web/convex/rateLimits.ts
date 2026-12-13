import { HOUR, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";
import { DAILY_BUDGET_CENTS, INGEST_BUDGET_CENTS, SESSION_QUESTIONS_PER_HOUR, SITE_QUESTIONS_PER_HOUR } from "./askConfig";

const DAY = 24 * HOUR;

// Everything that costs money is limited per visitor session and site-wide (sessions are free to make), plus a daily
// spend budget charged with the actual cost of each call.
export const rateLimiter = new RateLimiter(components.rateLimiter, {
  askSession: { kind: "fixed window", rate: SESSION_QUESTIONS_PER_HOUR, period: HOUR },
  askSite: { kind: "fixed window", rate: SITE_QUESTIONS_PER_HOUR, period: HOUR },
  spendCents: { kind: "token bucket", rate: DAILY_BUDGET_CENTS, period: DAY, capacity: DAILY_BUDGET_CENTS },
  ingestCents: { kind: "token bucket", rate: INGEST_BUDGET_CENTS, period: DAY, capacity: INGEST_BUDGET_CENTS },
});
