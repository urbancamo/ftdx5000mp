# CLAUDE.md

Project guidance for AI agents working in this repository.

## What this is

The **FTDX5000MP Information Repository**: information on the Yaesu **FTDX5000** series (FTDX5000, FTDX5000D,
FTDX5000MP) HF transceiver. Yaesu's publications, and microHAM's manuals for two station interfaces, are converted into a **library** on the web site (today the operating
manual, the CAT operation reference, the SM-5000 Station Monitor manual, the SCU-17 USB Interface manual (the pages
that apply to the FTDX5000), the DMU-2000 Data Management Unit manual and its Technical Supplement, the VL-1000 amplifier and VP-1000 power supply manuals with the VL-1000
Technical Supplement, the micro KEYER III and microKEYER II manuals and the Technical Supplement), with search across all of them and a public "Ask"
feature where Claude answers questions from a search index of that content, citing and hyperlinking every source.

Requirements and plans: `docs/requirements/convert-manual/` (the manual conversion, search and Ask) and
`docs/requirements/library/` (the multi-publication library, the CAT reference, the front-panel explorer).
Source PDFs are in `docs/assets/` (Git LFS). Every source we use — documents in `docs/assets/`
and online sources — is listed with its attribution in [`docs/CATALOG.md`](docs/CATALOG.md). **Catalogue a source
before converting, ingesting or indexing anything from it.**

**Current phase: publications.** More publications are added as library entries (see below). External sources (groups.io first, then other web sources) come later through
a scheduled ingest. Build everything so that adding a source is a new adapter, not a redesign — see
"Source-agnostic core" below.

## Layout

A pnpm + Turborepo monorepo, the same framework as `~/code/sorcerers-cave`:

- `packages/corpus` — the source-agnostic contract: `Document`, `Block`, `Chunk`, `Attribution`, plus pure helpers
  (chunking, inline-text parsing). Pure TypeScript, no I/O.
- `packages/library` — the converted publications as reviewed `Document`s: the registry in `src/publications.ts`, and
  `content/<publication>/<slug>.json` with figures in `content/<publication>/figures`; a typed loader (`LIBRARY`) and a
  light outline (`@ftdx5000/library/outline`, sections load on demand). Section ids are `<publication>/<slug>`, pages
  are `/library/<publication>/<slug>`, and `collection` is the publication id.
- `packages/manual-convert` — the PDF → `Document` pipeline for every publication (`src/publications.ts`: PDF, page
  offset, furniture, section map). Scratch output goes to the ignored `work/<publication>/`.
- `apps/web` — React 19 + Vite + Tailwind 4 SPA (home page with the front-panel explorer, library, search, Ask) with a
  co-located Convex backend in `apps/web/convex` (corpus tables, full-text and vector search, the Ask action, rate
  limits). Dev deployment: `pleasant-crab-673`. After changing library content:
  `pnpm --filter @ftdx5000/manual-convert build-index`, deploy, then `npx convex run ingest:syncLibrary` (from
  `apps/web`), which also re-embeds changed chunks for the vector index (Voyage AI; needs `VOYAGE_API_KEY` in the Convex
  environment).
- To add a publication: catalogue it, add it to `packages/library/src/publications.ts` and
  `packages/manual-convert/src/publications.ts`, convert into `content/<id>/`, `build-index`, `syncLibrary`. The site,
  search and Ask pick it up with no other changes.
- The service manual's parts lists and board layouts are not sections: `content/technical-supplement/parts` and
  `layouts` (from `manual-convert/src/parts.ts` and `layouts.ts`), types in `@ftdx5000/library/parts`, pages under
  `/parts`. Its exploded views and diagrams are ordinary sections of drawings (`manual-convert/src/diagrams.ts`).
  The VL-1000 and DMU-2000 Technical Supplements' drawings come from `supplement-drawings.ts`, and their parts share
  `/parts` as `vl-1000-<unit>` and `dmu-2000-<unit>`. See `docs/requirements/convert-manual/service-manual-plan.md` (published with its PDF by the owner's decision, 2026-12-07).
- Links from names in the operating manual's, SM-5000 manual's, SCU-17 manual's, DMU-2000 manual's, VL-1000 publications', microHAM keyer manuals' and Technical Supplement's text (the publications in `LINKED`, `links/record.ts`) (menu items, page references, controls, connectors, indications, accessories, features, modes;
  `docs/requirements/hyperlink/`) are a record
  beside the content, never markup inside it: `manual-convert/src/links/` finds them (one `Category` per kind of thing,
  names, home headings, CAT pairings, spellings and exceptions by hand; a home heading that goes missing stops the build) and `build-links` writes `packages/library/links/` (read `report.txt` and its diff).
  Run it after changing library content; a test fails if the committed record is stale. The site draws links and the
  `/ref/<category>/<id>` pages from it; a span with an `href` (a page reference) is a plain link to `#page-<N>`, an anchor
  every section has where each printed page begins. A missing link is better than a wrong one.
- `packages/source-groupsio` — the groups.io FTdx-5000 adapter (`docs/requirements/groupsio/`): fetch, clean, triage,
  summarise, then `documents.ts` and `upload.ts --send`. Members' words stay in its ignored `work/` folder and in
  Convex, never in the repository. A daily Convex cron (`apps/web/convex/groupsio.ts`) reads new and changed topics.
  Remove a thread or an author with `community:withdraw`.
- Other source adapters go in their own packages, each producing corpus `Document`s.
- `docs/` — `requirements/<topic>/` (requirements + plan per piece of work), `specs/`, `assets/`, `deployment/`
  (Vercel + Convex, `pnpm release`; see `docs/deployment/README.md`).

## Commands

```bash
pnpm install
pnpm test          # all packages via turbo
pnpm typecheck
pnpm check         # typecheck + tests + verify every converted section; run before committing
# conversion (packages/manual-convert; see docs/requirements/convert-manual/trial-report.md). Each command takes an
# optional publication id (operating-manual, cat-reference, station-monitor, scu-17, dmu-2000, vl-1000, vp-1000, vl-1000-supplement, dmu-2000-supplement, micro-keyer-iii, micro-keyer-ii, technical-supplement) then slugs; with none it runs over every publication.
pnpm --filter @ftdx5000/manual-convert extract [pub] [slug…]   # page text + renders into work/<pub>/
pnpm --filter @ftdx5000/manual-convert crop [pub] [slug…]      # cut figures from the PDF
pnpm --filter @ftdx5000/manual-convert verify [pub] [slug…]    # check sections against the PDF text layer
pnpm --filter @ftdx5000/manual-convert build-index             # regenerate the library index and outline
pnpm --filter @ftdx5000/manual-convert build-links             # regenerate the links in the manuals
node packages/manual-convert/src/preview.ts              # local side-by-side review page
# once apps/web exists:
pnpm --filter web convex   # Convex dev deployment, keeps functions in sync
pnpm --filter web dev      # http://localhost:5173
```

## Rules

### Attribution is structural, never optional

Every piece of content carries its author, title and a link (`Attribution` in `packages/corpus`). Nothing is stored,
indexed or shown without it. The manual is attributed to Yaesu Musen Co., Ltd. and links to its HTML section anchor and
the PDF page. Every Ask answer cites the chunks it used, as numbered, hyperlinked footnotes naming the author. If a
change would let content reach the index or the page without attribution, it is wrong.

### Source-agnostic core

`packages/corpus`, the Convex search/index tables and the Ask flow must not special-case the manual. They work on
`Document`/`Chunk` and branch only on `source` and `authority` (`official` vs `community`). Source-specific code lives in
that source's package (conversion, fetching, cleaning) and ends by emitting `Document`s. Community content never edits
manual text: it is a separate `Document`, optionally linked to manual sections via `relatesTo`, and always shown with a
"community" badge.

### Manual fidelity

`packages/library/content` is the source of truth for the site. Its wording must match the PDF; every block keeps its
printed `page` (PDF page = printed page + the publication's `printedOffset`: 2 for the operating manual, 1 for the CAT reference, 0 for the station monitor and microHAM keyer manuals, 2 for the SCU-17 and DMU-2000 manuals, 1 for the VL-1000 manual, 0 for the VP-1000 sheet and VL-1000 supplement). Once a section has been reviewed by a human it is marked reviewed and the pipeline must not overwrite it —
re-running conversion produces a diff to inspect, not a silent replacement. Corrections and errata are added as
attributed notes, not by changing Yaesu's text. Add no headings or captions the manual does not print. Content read
from a drawing (pin labels, etc.) is marked `transcribed`. `verify` must report nothing invented or out of sequence
before a section is offered for review. Tables (menu settings, CAT commands, specifications) are checked cell by cell.

### Claude API

- Calls run only inside Convex actions (or pipeline scripts); the key lives in the Convex environment / local env,
  never in the client.
- Use the official `@anthropic-ai/sdk`. Model IDs are set in one place; never hard-code them at call sites.
- Pass the model call in as a function (as `ModelCall` in sorcerers-cave `storyWriter.ts`) so logic is testable without
  the API, and record tokens and cost for every call.
- Answers are grounded: retrieved chunks go in as documents with citations enabled; if retrieval finds nothing
  relevant, say so rather than answering from general knowledge.

### Public site: rate limits on everything that costs money

Every endpoint that calls Claude or an embedding API goes through the rate limiter (modelled on sorcerers-cave
`convex/rateLimits.ts`: fixed-window counters per user **and** a site-wide cap, since anonymous accounts are free),
plus a daily spend cap. Cap question length and `max_tokens`.

### Rendering third-party text

Never `dangerouslySetInnerHTML`. Content is rendered from `Block`s with the restricted inline markup
(`**bold**`, `*italic*`, `` `code` ``); links are rendered by the app, with `rel="noopener nofollow"` for community sources.

### Keep the docs in step

When a change alters behaviour described in `docs/requirements/<topic>/plan.md` or a spec in `docs/specs/`, update it in
the same change. New pieces of work get their own `docs/requirements/<topic>/` folder with `requirements.md` and `plan.md`.

## Convex

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`apps/web/convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.
