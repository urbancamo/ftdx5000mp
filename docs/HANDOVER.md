# Handover / working memory

Last updated 2026-12-07, with the `v0.9.0` release. It records state that is not in the code, the commits or the
ignored `work/` folders. Update it or delete it once it is out of date.

## Where things stand

- Library, live since `v0.4.0`: operating manual, CAT reference, SM-5000 Station Monitor manual and the Technical
  Supplement (introduction, specifications, alignment, parts lists, board drawings, and its PDF to download). Both
  Vertex Standard publications are credited as printed. The production index has 108 documents and its vector index is
  complete.
- Publishing the Technical Supplement and its PDF, on the site and in the public repository, was the owner's decision
  (2026-12-07). `docs/deployment/README.md` says how to withdraw it.
- The development Convex deployment (`pleasant-crab-673`) has **not** had `v0.4.0`'s functions or content.
- Voyage limits an account with no payment method to 3 requests and 10K tokens a minute, which stalls indexing; a card
  was added on 2026-12-07.
- groups.io consent: the owner is seeking the moderators' agreement and has said to proceed on the assumption it will
  be given (recorded in `docs/CATALOG.md` and `docs/requirements/groupsio/requirements.md`). Record who agreed, when and
  any conditions there when it arrives; also ask them for the group's guidelines.

## Hyperlinking (`docs/requirements/hyperlink/`)

- Stage 1, menu items, is live in `v0.5.0` (2026-12-07). The owner chose to release it; whether the sample in
  `stage-1-sample.md` has been read is not recorded. Not tried on a real phone or with a real screen reader.
- Left for later from the review: on a narrow screen the summary can cover its own word; an item page can show
  "Loading…" indefinitely if its section fails to download; no automated test of the narrow layout.
- Stages 2–8 are live in `v0.6.0` (2026-12-07; owner: "do stages 3-8 together, then release"). Link counts are in the design.
  Samples for stages 3–8 were not read by the owner before release; `stage-3-8-sample.md` lists some of each kind to
  read, and corrections go in `exceptions.ts` or the catalogues, then a patch release.
- Left for later from the stage 2 review (none new with stage 2): reloading a section opens it at the top; a mangled
  address such as `#%E0` breaks the section page; item pages (`/ref/…`) open at the top even on Back; a page reached by
  a link from far down a section can open part-way down instead of at the top (seen on the home page).
- Since `v0.6.1` every mention is linked (owner, after finding repeats unlinked on the CW Convenience page), except
  features and modes (once per section), a thing's own description, and cases that cannot be told apart.
- The manual sometimes names one control and means another (p. 21 `[SPEED]` under PITCH and DELAY, p. 64 `[NOTCH]` in
  the DNR steps, and others); those are not linked (`exceptions.ts` says why). Worth attributed notes some day.
- Left for later from the stages 3–8 review: the VFO-B DNF button is printed as “(VFO-A)” (check the PDF), so its page
  looks duplicated; accessory pages other than FH-2 and MH-31B8 quote the whole options table; the SM-5000 page could
  point to its own manual; `[RX ANT]` and `[SPLIT]` could also be paired with CAT `AN` and `QS`; a spelling shared by two
  catalogue items would silently take the later one; packet's “LSB” links to the SSB mode.
- Stage 9 (part references in the service manual) is not started. Schematics are parked as a future feature.

- The SM-5000 manual has links, and names in headings link, including a thing's own heading (`v0.8.0`, 2026-12-07).
  Neither had a separate review. The CAT reference has no links.
- The Technical Supplement's sections have links (`v0.9.0`, 2026-12-07), without a separate review. [FLT],
  [SUB(VFO-B)], [ANT 1/2] and [MNU] are printed there but match no control, so are left plain.

## Zooming drawings (`docs/requirements/zoom/`)

- Parts layout drawings and Technical Supplement figures can be zoomed (`v0.7.0`, 2026-12-07). Pinch was tried only in
  a desktop browser pretending to be a phone, not on a real phone or in Safari; no separate review.
- Some parts, such as VRF C2005, have no shaded square because the list's square cannot be placed on that drawing's
  grid; their pages now open on the whole board.

## Technical Supplement (plan in `docs/requirements/convert-manual/service-manual-plan.md`)

- Awaiting human review, the alignment procedures first: a wrong setting there could affect a radio. Five places where
  the manual appears to be wrong carry attributed site notes.
- Seen once on the live site: Ask added an inference of its own to an alignment answer (that a misprinted starting level
  "matters less"). Holding Ask more strictly to the text for procedures is an open question.
- "All assets should be available as a separate downloadable item" (the requirements): only the service manual's PDF
  is offered so far.
- The exploded views, all diagrams and a parts layout page per board are live (`v0.11.0`, 2026-12-07): see "Stage 2" in
  the plan. Not separately reviewed. Left open: parts layout images keep the printed title and footer; the DVS layout is
  shown in grey; some contents page ranges span pages shown elsewhere; parts lists are not in the contents.
- Not agreed yet: finding parts on the schematics (parked), exact positions on boards, following connections.

## groups.io work (`packages/source-groupsio`, plan in `docs/requirements/groupsio/plan.md`)

Phases 2, 4 (except the daily sync), 5 and 6 are on the local branch `groupsio-adapter`, not pushed or merged.
**The dev deployment holds the threads (loaded 2026-12-07): 672 documents, about 6,300 chunks, all embedded.
Production holds none.** `node src/documents.ts` rebuilds the ignored `work/full/documents.json` from the downloaded
messages; `node src/upload.ts --send` loads it into dev. Its last step (`embeddings:embedMissing`) can outlast the CLI
("fetch failed"): the server carries on; wait, then run it again to confirm nothing is left.

The trial showed faults in cleaning, now fixed: HTML that groups.io marks as plain text (827 messages), line breaks lost,
and other people's call signs credited to the writer. The summaries were generated before these fixes, from the text with
the faults, and have not been regenerated. Next: the owner's trial on dev, the daily sync, phase 7 (docs). The owner
reported permission granted (2026-12-07); who, how and conditions still to be recorded in `docs/CATALOG.md`.

- Phase 1 pilot done, and the full run finished on 2026-12-07 (results of both in plan.md). Its output is in the ignored
  `work/full/results.json` on the Mac.
- The owner accepted triage's pre-filled answers without labelling (2026-12-07), so precision and recall are not
  measured and `score.ts` has not been run. The review page and `score.ts` read `work/pilot.json`, on the Mac.
- Next phases (plan.md "Order of work"): 2 adapter/mapping to corpus `Document`s, 3 triage/summary pipeline, 4 Convex
  tables + daily sync cron + withdrawal, 5 retrieval weighting and Ask prompt, 6 `/community` web pages, 7 docs.

## Setting up a machine

- Keys go in the repo-root `.env` (ignored): `ftdx5000mp` (Anthropic), `ftdx5000mp-groupsio`, `ftdx5000mp-voyage` and
  `ftdx5000mp-convex-deploy` (production deploy key); see `packages/source-groupsio/src/env.ts` for the format.
- Releasing needs `vercel link` (project `agilemindswork/ftdx5000mp`) and `urbancamo` as the active `gh` account.
- Source PDFs, figures and drawings are Git LFS: run `git lfs pull` before building or releasing.
- Releasing and loading the production index, with or without `.env.local`: `docs/deployment/README.md`.
