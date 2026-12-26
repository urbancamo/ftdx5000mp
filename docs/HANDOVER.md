# Handover / working memory

Last updated 2026-12-13, with the `v0.14.0` release. It records state that is not in the code, the commits or the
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

## Review

- 2026-12-13: the owner signed off the converted publications ("everything looks good"), so all 170 sections are
  `reviewed: true` and the site shows no "not yet reviewed" badge. The conversion scripts will not overwrite them. New
  conversions start unreviewed.

## SCU-17 manual (2026-12-12)

- Live since `v0.13.0` (2026-12-12; owner: "release it", before review). Reviewed by the owner 2026-12-13.
- The chunker now indexes a heading with only a drawing under it (six new chunks).

## DMU-2000 Technical Supplement (2026-12-26)

- On branch `add-dmu-2000-service-manual`, not released. **Awaiting human review** (`reviewed: false`): please check
  the drawings' crops by eye.
- Publishing it and its PDF was the owner's decision (2026-12-26).

## VL-1000 amplifier manuals (2026-12-13)

- VL-1000 operating manual, VP-1000 sheet and VL-1000 Technical Supplement, converted. **Awaiting human review**
  (`reviewed: false`). Released by the owner's decision before review (2026-12-13).
- Please check by eye: the drawings' crops, and that the four outlined parts lists and the power supply boards are
  acceptable as pictures rather than searchable parts.
- The supplement's alignment text and its “PA Unit Alignment Points” drawing give different currents for VR5003 and
  VR5004 (`docs/requirements/convert-manual/errata.md`). Both are shown as printed.

## microHAM keyer manuals (2026-12-13)

- micro KEYER III and microKEYER II, converted in full. **Awaiting human review** (50 sections, `reviewed: false`, so
  they show the “not yet reviewed” badge). Live since `v0.14.0`.
- **Permission to publish: pending** (owner, 2026-12-13, who decided to publish meanwhile). Record the answer in
  `docs/CATALOG.md`; if refused, withdraw both manuals.
- Ask retrieval weakness seen while testing: “On the microKEYER III, how do I connect a straight key?” said the passages
  did not cover it, though the MK III note on p. 48 does. The keyword half of the search returned unrelated DMU-2000
  passages for the whole question, which took places from the vector hits. It is not particular to these manuals.
- Suspected printed errors are listed in `docs/requirements/convert-manual/errata.md`.

## DMU-2000 manual (2026-12-12)

- Live since `v0.13.0` (2026-12-12; owner: "release it", before review). Reviewed by the owner 2026-12-13.
- Suspected printed errors are listed in `docs/requirements/convert-manual/errata.md`.
- The key reference table repeats on most pages, so search snippets can be mostly key names.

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

- Reviewed by the owner 2026-12-13. Five places where the manual appears to be wrong carry attributed site notes.
- Seen once on the live site: Ask added an inference of its own to an alignment answer (that a misprinted starting level
  "matters less"). Holding Ask more strictly to the text for procedures is an open question.
- "All assets should be available as a separate downloadable item" (the requirements): only the service manual's PDF
  is offered so far.
- The exploded views, all diagrams and a parts layout page per board are live (`v0.11.0`, 2026-12-07): see "Stage 2" in
  the plan. Left open: parts layout images keep the printed title and footer; the DVS layout is
  shown in grey; some contents page ranges span pages shown elsewhere; parts lists are not in the contents.
- Not agreed yet: finding parts on the schematics (parked), exact positions on boards, following connections.

## groups.io work (`packages/source-groupsio`, plan in `docs/requirements/groupsio/plan.md`)

Live since `v0.12.0` (2026-12-08): 672 threads, 6,323 chunks, all embedded, in production. Summaries were regenerated
that day from the corrected posts. The **dev** deployment still holds the older summaries (reload with
`node src/upload.ts --send`). The new `work/full/results.json` and `documents.json` are only on the Mac.

Left to do:

- Record in `docs/CATALOG.md` who gave the group's permission, how and on what conditions; ask for its guidelines.
- The daily sync is not built: production does not pick up new messages.
- Three automated "Group Notification" messages are credited to that sender, though they carry a member's words
  (threads 110953544, 117189929, 122590582). Withdrawing that member would not remove them.
- The list's filters show "not-applicable" and "accessory" unformatted.
- Seen once on the live site: Ask repeated points from a thread's generated caveats ("The thread notes…") with no
  footnote.
- Triage's precision and recall were never measured (the owner accepted its answers, 2026-12-07).

## Setting up a machine

- Keys go in the repo-root `.env` (ignored): `ftdx5000mp` (Anthropic), `ftdx5000mp-groupsio`, `ftdx5000mp-voyage` and
  `ftdx5000mp-convex-deploy` (production deploy key); see `packages/source-groupsio/src/env.ts` for the format.
- Releasing needs `vercel link` (project `agilemindswork/ftdx5000mp`) and `urbancamo` as the active `gh` account.
- Source PDFs, figures and drawings are Git LFS: run `git lfs pull` before building or releasing.
- Releasing and loading the production index, with or without `.env.local`: `docs/deployment/README.md`.

## groups.io daily sync and favicon (2026-12-13)

A Convex cron now reads new and changed groups.io topics each day (`docs/requirements/groupsio/plan.md`, "The daily
sync"). Released in v0.16.0; `GROUPSIO_API_KEY` is set on production and the first run there added 1 thread and updated 1. New threads go on the site
without anyone reading them first; triage's accuracy has not been measured. The site has a favicon
(`apps/web/public/favicon.svg`).
