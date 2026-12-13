/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as anthropic from "../anthropic.js";
import type * as ask from "../ask.js";
import type * as askConfig from "../askConfig.js";
import type * as askCore from "../askCore.js";
import type * as community from "../community.js";
import type * as crons from "../crons.js";
import type * as embeddings from "../embeddings.js";
import type * as groupsio from "../groupsio.js";
import type * as ingest from "../ingest.js";
import type * as rateLimits from "../rateLimits.js";
import type * as search from "../search.js";
import type * as voyage from "../voyage.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  anthropic: typeof anthropic;
  ask: typeof ask;
  askConfig: typeof askConfig;
  askCore: typeof askCore;
  community: typeof community;
  crons: typeof crons;
  embeddings: typeof embeddings;
  groupsio: typeof groupsio;
  ingest: typeof ingest;
  rateLimits: typeof rateLimits;
  search: typeof search;
  voyage: typeof voyage;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
