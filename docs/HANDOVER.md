# Handover / working memory

Written 2026-12-07 after the IDE crashed, so work can resume on another machine. It records state that is not in the
code, the commits or the ignored `work/` folders. Update it or delete it once it is out of date.

## Where things stand

- Library: operating manual, CAT reference and SM-5000 Station Monitor manual are live in `v0.3.0` (released
  2026-12-07, the first release to include the SM-5000). It is credited as printed, to *Vertex Standard Co., Ltd.*
  (owner's decision 2026-12-06). The production index has 71 documents.
- The vector index is complete (755 of 755 chunks). Voyage limits an account with no payment method to 3 requests
  and 10K tokens a minute, which stalls indexing; a card was added on 2026-12-07.
- groups.io consent: the owner is seeking the moderators' agreement and has said to proceed on the assumption it will
  be given (recorded in `docs/CATALOG.md` and `docs/requirements/groupsio/requirements.md`). Record who agreed, when and
  any conditions there when it arrives; also ask them for the group's guidelines.

## groups.io work (`packages/source-groupsio`, plan in `docs/requirements/groupsio/plan.md`)

- Phase 1 pilot done, and the full run finished on 2026-12-07 (results of both in plan.md). Its output is in the ignored
  `work/full/results.json` on the Mac.
- **Still awaiting the owner's labels** on about 100 threads, then `node src/score.ts <labels.json>` for triage
  precision and recall. The review page and `score.ts` read `work/pilot.json`, which was copied to the Mac on
  2026-12-07; the page is rebuilt as `work/review.html`.
- Next phases (plan.md "Order of work"): 2 adapter/mapping to corpus `Document`s, 3 triage/summary pipeline, 4 Convex
  tables + daily sync cron + withdrawal, 5 retrieval weighting and Ask prompt, 6 `/community` web pages, 7 docs.

## Setting up a machine

- Keys go in the repo-root `.env` (ignored): `ftdx5000mp` (Anthropic), `ftdx5000mp-groupsio`, `ftdx5000mp-voyage` and
  `ftdx5000mp-convex-deploy` (production deploy key); see `packages/source-groupsio/src/env.ts` for the format.
- Releasing needs `vercel link` (project `agilemindswork/ftdx5000mp`) and `urbancamo` as the active `gh` account.
- To load the production index without `.env.local`, set `CONVEX_DEPLOY_KEY` to the deploy key and run
  `npx convex run ingest:syncLibrary` from `apps/web`.
