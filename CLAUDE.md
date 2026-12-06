# CLAUDE.md

Project guidance for AI agents working in this repository.

## What this is

The definitive online manual for the Yaesu **FTDX5000** series (FTDX5000, FTDX5000D, FTDX5000MP) HF transceiver:
the official operating manual converted to a web site, plus a public "Ask" feature where Claude answers questions
from a search index of that content, citing and hyperlinking every source.

Requirements and plan: `docs/requirements/convert-manual/` (`requirements.md`, `plan.md`).
Source PDF: `docs/assets/FTDX5000_OM_ENG_EH036H207.pdf` (Git LFS). Every source we use — documents in `docs/assets/`
and online sources — is listed with its attribution in [`docs/CATALOG.md`](docs/CATALOG.md). **Catalogue a source
before converting, ingesting or indexing anything from it.**

**Current phase: the manual only.** External sources (groups.io first, then other web sources) come later through
a scheduled ingest. Build everything so that adding a source is a new adapter, not a redesign — see
"Source-agnostic core" below.

## Layout

A pnpm + Turborepo monorepo, the same framework as `~/code/sorcerers-cave`:

- `packages/corpus` — the source-agnostic contract: `Document`, `Block`, `Chunk`, `Attribution`, plus pure helpers
  (chunking, inline-text parsing). Pure TypeScript, no I/O.
- `packages/manual` — the converted manual as reviewed `Document`s (`content/`, figures beside them) and a typed loader.
- `packages/manual-convert` — the PDF → `Document` pipeline (Node scripts; scratch output goes to the ignored `work/`).
- `apps/web` — React 19 + Vite + Tailwind 4 SPA (manual viewer, search) with a co-located Convex backend in
  `apps/web/convex` (corpus tables, full-text search; later the Ask action, rate limits, ingest crons). Dev deployment:
  `pleasant-crab-673`. After changing manual content: `pnpm --filter @ftdx5000/manual-convert build-index`, deploy, then
  `npx convex run ingest:syncManual` (from `apps/web`), which also re-embeds changed chunks for the vector index
  (Voyage AI; needs `VOYAGE_API_KEY` in the Convex environment).
- Future source adapters go in their own packages (e.g. `packages/source-groupsio`), each producing corpus `Document`s.
- `docs/` — `requirements/<topic>/` (requirements + plan per piece of work), `specs/`, `assets/`, `deployment/`
  (Vercel + Convex, `pnpm release`; see `docs/deployment/README.md`).

## Commands

```bash
pnpm install
pnpm test          # all packages via turbo
pnpm typecheck
pnpm check         # typecheck + tests + verify every converted section; run before committing
# manual conversion (packages/manual-convert; see docs/requirements/convert-manual/trial-report.md):
pnpm --filter @ftdx5000/manual-convert extract [slug…]   # page text + renders into work/
pnpm --filter @ftdx5000/manual-convert crop [slug…]      # cut figures from the PDF
pnpm --filter @ftdx5000/manual-convert verify [slug…]    # check sections against the PDF text layer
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

`packages/manual/content` is the source of truth for the site. Its wording must match the PDF; every block keeps its
printed `page` (PDF page = printed page + 2). Once a section has been reviewed by a human it is marked reviewed and the pipeline must not overwrite it —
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
