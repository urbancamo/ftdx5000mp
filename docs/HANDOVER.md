# Handover / working memory

Written 2026-12-07 after the IDE crashed, so work can resume on another machine. It records state that is not in the
code, the commits or the ignored `work/` folders. Update it or delete it once it is out of date.

## Where things stand

- Library: operating manual, CAT reference and SM-5000 Station Monitor manual are converted and merged (`3b8496a`).
- **SM-5000 attribution changed** (owner's decision 2026-12-06): credited as printed, to *Vertex Standard Co., Ltd.*
  (Yaesu's company name in 2011), author link still `https://www.yaesu.com`. Done in `packages/library/src/publications.ts`
  (`VERTEX_STANDARD`), the five `content/station-monitor/*.json` files, the regenerated outline, `docs/CATALOG.md`, and
  the web test now reads `pub.publisher.name`. **Still to do:** run `build-index`, deploy, and
  `npx convex run ingest:syncLibrary` (from `apps/web`) so the live index carries the new author.
- groups.io consent: the owner is seeking the moderators' agreement and has said to proceed on the assumption it will
  be given (recorded in `docs/CATALOG.md` and `docs/requirements/groupsio/requirements.md`). Record who agreed, when and
  any conditions there when it arrives; also ask them for the group's guidelines.

## groups.io work (`packages/source-groupsio`, plan in `docs/requirements/groupsio/plan.md`)

- Phase 1 pilot done (results in plan.md, "Pilot results"). **Still awaiting the owner's labels** on about 100 threads in
  the review page (`work/review.html`, made by `node src/review.ts`), then `node src/score.ts` for triage
  precision and recall.
- Full run (`node src/full.ts`, Message Batches API, resumable through `work/full/state.json`) was **interrupted after
  the triage batch was submitted**:
  - triage batch id: `msgbatch_01AUSeL5LiuaEe7p96EdDHix` (submitted 2026-12-06 about 21:01 UTC; batch results stay
    retrievable for 29 days)
  - the summary batch had not been submitted.
- `client.ts` now de-duplicates topics returned twice by `gettopics` paging (sticky topics, or topics updated while paging).
- To resume on a new machine:
  1. Put the keys in the repo-root `.env` (ignored): `ftdx5000mp` (Anthropic) and `ftdx5000mp-groupsio` (groups.io
     API key); see `src/env.ts` for the format.
  2. Recreate `packages/source-groupsio/work/full/state.json` with
     `{"triageBatch": "msgbatch_01AUSeL5LiuaEe7p96EdDHix"}` so the triage batch is not paid for twice.
  3. `node src/full.ts` from `packages/source-groupsio`. It refetches the 965 topics into the ignored
     `work/topics/` (the work folder, about 26 MB, did not come with the repo), collects the triage results, submits
     the summary batch and writes `work/full/results.json`. Topic ids must match the triage batch's `custom_id`s:
     any topic that is new since then has no triage result and is simply not summarised.
  4. Record the full-run figures (relevant count, errors, cost) in plan.md next to the pilot results.
- Next phases after that (plan.md "Order of work"): 2 adapter/mapping to corpus `Document`s, 3 triage/summary pipeline,
  4 Convex tables + daily sync cron + withdrawal, 5 retrieval weighting and Ask prompt, 6 `/community` web pages,
  7 docs.
