# FTDX5000 Definitive Manual — Plan

> Since 2026-12-06 the manual is one publication in a library (`packages/library`, `/library/<publication>/…`); see
> [`../library/plan.md`](../library/plan.md). Paths below that say `packages/manual` now read `packages/library/content/operating-manual`.

Status: draft for review · 2026-12-06 · stack decided: same framework as `~/code/sorcerers-cave`

## 1. Decisions so far

| Topic | Decision |
|---|---|
| Audience | **Public site** — rate limiting required |
| Search / answers | Claude (Anthropic API), grounded on a vector index |
| Attribution | Every piece of content carries author, source and hyperlink; every answer cites the chunks it used |
| Freshness | A scheduled agent ingests groups.io and other sources |
| Output format | HTML site rendered from structured blocks (no Markdown stage) |
| Hosting / stack | **Convex + Vercel**, pnpm + Turborepo monorepo, React 19 + Vite SPA — mirrors sorcerers-cave |
| Phasing | **Manual first**; external sources later, but the core is source-agnostic from day one |

## 2. Architecture overview

```
                ┌──────────────────────────────┐
 PDF manual ──▶ │ Conversion pipeline (offline)│──▶ packages/manual/content (Documents + figures)
                └──────────────────────────────┘            │
                                                            ▼
 groups.io / web ─▶ Scheduled ingest agent ──▶  Convex: documents, chunks (+ embeddings),
                                                 sources, authors, ingest runs
                                                            │
                          ┌─────────────────────────────────┤
                          ▼                                 ▼
               Manual viewer (static HTML,       Ask endpoint: rate limit → hybrid search
               anchored sections, page refs)     → Claude answer with citations → UI
```

Three separable parts: **(A)** manual conversion, **(B)** knowledge store + ingest, **(C)** public web app.

## 3. Phase A — Manual conversion

Facts about the source: 148 pages, InDesign export, text layer is clean (no OCR), **two-column layout**,
~300 embedded images, many tables (menu settings, specs, CAT commands).

1. **Split by section** using the table of contents (pages 2–3) to get a section → page-range map.
2. **Per-page extraction**: `pdftotext -layout` for text, `pdftoppm` page renders (PNG) and
   `pdfimages` for figures.
3. **Structuring pass with Claude**: send each page render + its extracted text, ask for structured
   corpus `Block`s (headings, ordered steps, tables, Note/Caution callouts, figure placeholders) as
   JSON via structured outputs. Text layer stops hallucinated wording; the image resolves column order and tables.
4. **Figures**: crop panel diagrams from page renders (vector art often isn't a single embedded image);
   keep as PNG/SVG with alt text.
5. **Stable anchors**: each section gets a slug (`#vrf-variable-rf-front-end-filter`) and every block
   records its **original PDF page number**, so citations can say "Manual §VRF, p. 54" and link to both
   the HTML anchor and the PDF page (`…pdf#page=54`).
6. **Verification**: automated diff of extracted words vs. converted words per page (flag pages with
   >2% drift), plus a human review checklist per section. Menu table and CAT command tables get
   cell-by-cell checks — they are the most-queried and easiest to corrupt.

Format: the manual is held as **structured data** — corpus `Document`s made of typed `Block`s
(`packages/corpus/src/types.ts`), the same approach as sorcerers-cave's structured manual. One model
serves three consumers: the HTML renderer, the chunker for the index, and later the community sources,
which emit the same `Document` shape. No Markdown stage; inline text allows only `**bold**`, `*italic*`
and `` `code` ``.

Output lives in the repo: `packages/manual/content/NN-section-slug.json`, figures beside it
(PNG via Git LFS). Each section carries a `reviewed` flag; the pipeline will not overwrite a reviewed
section, it writes a diff to `work/` instead.

## 4. Phase B — Knowledge store and ingest

### 4.1 Data model (Convex tables)

- `sources` — `type` (manual | groupsio | web | video…), `name`, `baseUrl`, licence/terms notes.
- `documents` — one per manual section / forum topic / web page: `sourceId`, `url`, `title`,
  `author`, `authorUrl`, `publishedAt`, `updatedAt`, `externalId`, `contentHash`, `status`.
- `chunks` — `documentId`, `text`, `anchor` / `messageId`, `pdfPage`, `embedding` (vector index),
  plus a **full-text search index** on `text`.
- `ingestRuns` — start/end, counts, errors (for monitoring the scheduler).

Attribution is structural: a chunk cannot exist without a document, and a document cannot be
stored without `url` + `author` (manual chunks are attributed to Yaesu Musen Co., Ltd.).

### 4.2 Chunking and embeddings

- Manual: chunk by section/sub-section (~300–800 tokens), never split a table or numbered procedure;
  prefix each chunk with its heading path ("Operation › CW › Keyer").
- Forum: one chunk per post, or per topic summary + per post for long threads. Strip quoted replies
  and signatures.
- Embeddings: Anthropic doesn't provide an embedding model; use **Voyage AI** (Anthropic's
  recommended partner) or similar. Corpus is small (a few thousand chunks), so embedding cost is
  negligible.
- **Hybrid retrieval** (vector + keyword) matters here: users will ask about exact tokens like
  "Menu 045", "FSK", "DMU-2000", "AI command". Merge results with reciprocal rank fusion and boost the
  official manual slightly.

*Built (`apps/web/convex/embeddings.ts`, `voyage.ts`):* Voyage `voyage-4`, 1,024 dimensions, one vector per chunk
in an `embeddings` table (kept apart from `chunks`, with `source`/`authority` filter fields), cosine similarity.
`ingest:syncLibrary` schedules `embeddings:embedMissing`, which embeds every chunk that has no vector (input type
`document`, 64 per request). A changed document's chunks are replaced and lose their vectors, so only new text is
embedded. Each run's tokens and list-price cost go to `usageLog`. Ask embeds the question (input type `query`) and
fuses the top 16 vector hits (cosine ≥ `MIN_VECTOR_SCORE`) with the top 16 keyword hits by reciprocal rank fusion
(k = 60), keeping 8. Its embedding tokens and cost are recorded in `askLog`. If embedding fails, it falls back to
keyword search. The search page stays keyword-only, which is free. Not done yet: the official-manual boost (only one
source so far). `MIN_VECTOR_SCORE` = 0.32, calibrated with `embeddings:probe`: the top hit for manual questions
scored 0.34–0.71, for off-topic questions 0.15–0.30. The gap is narrow, so it needs re-checking with real questions. Changing the model means deleting the
`embeddings` rows and running `embedMissing` again.

### 4.3 Scheduled ingest agent

- Runs on a schedule (e.g. nightly). Per source: fetch new/changed items since last cursor → normalise
  → dedupe by `externalId` + `contentHash` → chunk → embed → upsert.
- **groups.io**: use the documented API (<https://groups.io/api>, labelled ALPHA, under active development)
  with a member account, not HTML scraping. Confirm the group's terms and moderator consent before
  republishing excerpts. Respect robots.txt and rate limits for any web sources. From the API reference:
  - Auth: an API key from groups.io account settings, sent as `Authorization: Bearer …` (no login, CSRF or 2FA
    step). Held only in the Convex environment (`GROUPSIO_API_KEY`), never in the repo or client.
  - Base `https://groups.io/api/v1/`. Reads need the group's `archives_visible` permission; whether a plain
    member has it on a members-only group must be checked with the real account.
  - **Backfill**: `downloadarchives` (needs `download_archives` permission) returns the whole archive as an
    mbox in a ZIP, from `start_msg_num` / `start_time`; limited to one call per person per group per 24 h.
  - **Incremental**: `getmessages` / `gettopics` sorted newest first, cursor-paged (`page_token` →
    `next_page_token`, `limit` ≤ 100), stopping at the last `msg_num` seen; `searcharchives` also takes
    `start_date` / `end_date`.
  - Message fields used: `msg_num`, `topic_id`, `subject`, `name` + `user_id` (author), `created` /
    `updated`, `body`, `is_plain_text`, `hashtags`. No permalink field: build it from the group name and
    `msg_num` (confirm the URL pattern against a real message).
  - HTTP 429 (empty body) means back off exponentially; numeric limits aren't stated.
  - Adapter lives in `packages/source-groupsio`: API client + mapping to corpus `Document`s (one per topic,
    posts as blocks with their own anchors and attribution), with quoted replies and signatures stripped.
- Relevance filter: a cheap Claude classification pass to drop off-topic posts (e.g. for-sale
  threads, chatter) and tag topics (CAT, digital modes, accessories, faults/repairs).
- Where it runs: Convex scheduled actions are fine for API-based fetches. If any source needs a
  headless browser or long-running crawl, run that worker on the home Linux box (or a GitHub Action)
  and push results into Convex through an authenticated HTTP endpoint — the store doesn't care where
  ingest runs.
- Takedown path: a `status: removed` flag per document/author, honoured by search, so an author can
  ask for their content to be withdrawn.

## 5. Phase C — Public web app

### 5.1 Manual viewer
- Static HTML pages generated from `content/manual`, sidebar TOC, deep-linkable anchors, page
  references, link to the original PDF page.
- Client-side keyword search over the manual (no LLM cost) for simple lookups.

*Built:* a React SPA rendering the `Block`s (no generated HTML). The page loads only the outline
(`@ftdx5000/library/outline`: each section's metadata, ~24 KB); a section's content is its own chunk, loaded when
the section is opened. Search is Convex full-text search (`search:search`), free of LLM cost. `build-index`
generates both `manual.generated.ts` (all sections, for Convex ingest and tests) and `outline.generated.ts`.

### 5.2 Ask (LLM) flow
1. Rate-limit check (see 5.3).
2. Optional query rewrite (expand abbreviations, "5000" → FTDX5000) — cheap model or skip.
3. Hybrid search → top ~8–12 chunks.
4. Claude call with chunks passed as document content blocks with **citations enabled**, so the
   response comes back with machine-readable citation spans that map to chunk → document → URL/author.
5. Stream the answer; render citations as numbered footnotes: *“[2] G4ABC, ‘FT-DX5000 FSK with
   N1MM’, groups.io/g/ftdx5000, 2024-03-11”*, each hyperlinked. Manual citations link to the HTML anchor
   and PDF page.
6. If retrieval finds nothing relevant, say so rather than answering from general knowledge.
7. Show a "manual vs community" badge per citation so users can weigh official vs anecdotal advice.

*Built (first version, `apps/web/convex/ask.ts`, `askCore.ts`, `askConfig.ts`):* keyword retrieval only
(Convex full-text, 8 chunks; vector search comes with embeddings), no query rewrite, a non-streamed answer at
`effort: "low"` with server-side refusal fallbacks (`fallbacks: "default"`). Citations map to chunk → document
→ URL, author and pages and render as numbered footnotes with a community badge where relevant. Every
question is logged in `askLog` with its passages, tokens and cost. The model call is injected (`ModelCall`)
so the flow is tested with a fake API. All settings (model, effort, `max_tokens`, limits, budget, prices)
live in `askConfig.ts`.

Model: default `claude-opus-5-5`; worth evaluating a cheaper model for this Q&A workload once there's
a small eval set (§8) — your call on cost/quality.

### 5.3 Rate limiting and abuse control (public site)
- Anonymous Convex Auth (as sorcerers-cave) gives every visitor a user id; fixed-window counters
  per user **and** site-wide (anonymous accounts are free to mint), modelled on sorcerers-cave
  `convex/rateLimits.ts`, admin-adjustable; global daily budget cap on Anthropic spend with a graceful "busy" message.
- Cap question length and `max_tokens`; cache answers for repeated/near-identical questions.
- Bot protection on the Ask endpoint (Cloudflare Turnstile or Vercel BotID).
- Anthropic API key held only server-side (Convex env var); workspace spend limit set in the Console.
- Optional later: sign-in (e.g. callsign + email) for higher limits.

*Built:* `@convex-dev/rate-limiter` (`convex/rateLimits.ts`): 10 questions per visitor per hour, 200 per hour
site-wide, and a daily spend budget (US$5) charged with each call's actual cost; questions are capped at 500
characters and answers at 8,000 tokens. **Deviation:** there is no sign-in yet, so the per-visitor limit keys on
a random id kept in the browser (`localStorage`). Anyone can mint new ids, so the site-wide cap and the
budget are the real protection; anonymous Convex Auth, bot protection and answer caching are still to do.

## 6. Repository layout (proposed)

Mirrors sorcerers-cave:

```
packages/corpus/          source-agnostic types + pure helpers (chunking, inline parsing)
packages/manual/          converted manual: content/*.json + figures, typed loader
packages/manual-convert/  PDF → Document pipeline (scratch in work/, gitignored)
packages/source-*/        (later) one adapter per external source, emitting Documents
apps/web/                 React 19 + Vite + Tailwind 4 SPA
apps/web/convex/          schema, search index, ask action, rate limits, auth, crons (ingest later)
evals/                    question set with expected sources
docs/requirements/<topic>/ requirements + plan per piece of work
docs/specs/, docs/deployment/, docs/assets/ (source PDF, Git LFS)
```

Language: TypeScript throughout. Deployment as sorcerers-cave: `dev` branch → Vercel Preview + Convex
dev; `main` → production via a release script.

## 7. Hosting: Convex + Vercel vs. Node on m5tea.uk (decided: Convex + Vercel)

| | Convex + Vercel | Node on home box (m5tea.uk) |
|---|---|---|
| Vector + full-text search | Built in | Add Postgres+pgvector or SQLite+sqlite-vec |
| Scheduled ingest | Convex crons/scheduled actions | cron/systemd timers |
| Rate limiting | Convex rate-limiter component | Implement (Redis or DB-backed) |
| Public exposure | Traffic never touches home network | Exposes home network; needs reverse proxy, TLS, DDoS consideration (Cloudflare Tunnel helps) |
| Uptime | Managed | Depends on home power/broadband |
| Ops burden | Low | Backups, patching, monitoring are yours |
| Cost | Free tiers likely sufficient at hobby scale; pay as usage grows | Hardware already owned |
| Lock-in | Moderate (Convex APIs) | None |

**Recommendation: Convex + Vercel.** For a public site with a paid LLM behind it, keeping abusive
traffic off your home network and getting search, scheduling and rate limiting built in outweighs the
lock-in. The home box stays useful as an optional ingest worker for anything that needs a browser or
long crawl, and m5tea.uk can point at the Vercel deployment (or a subdomain such as
`ftdx5000.m5tea.uk`).

## 8. Milestones

1. **M0 — Setup**: repo scaffold, Convex + Vercel projects, domain, Anthropic + Voyage keys.
2. **M1 — Conversion**: pipeline for 5 representative sections (prose, menu table, panel diagram,
   CAT commands); review quality; then full manual.
3. **M2 — Viewer**: static manual site published with anchors and page refs.
4. **M3 — Index + Ask (manual only)**: chunk/embed manual, hybrid search, cited answers, rate limits.
   Build an eval set of ~50 real questions with expected source sections.
5. **M4 — Ingest**: groups.io via API (after permission), relevance filter, scheduler, takedown flag.
6. **M5 — Further sources**: other web sources, YouTube transcripts, accessory manuals (DMU-2000,
   μ-Tuning kits, SP-901), mods/service notes.
7. **M6 — Hardening**: monitoring of ingest runs and spend, answer caching, feedback button
   ("was this helpful / wrong citation").

## 9. Open questions

1. ~~Confirm hosting~~ — Convex + Vercel, same framework as sorcerers-cave.
2. Which groups.io groups (e.g. the FTDX5000 group, Yaesu-wide groups)? Do you have API access /
   moderator agreement?
3. Other priority sources (YouTube, QRZ reviews, Yaesu FAQs, accessory manuals, CAT reference)?
4. Should the Ask feature require sign-in, or anonymous with rate limits?
5. Domain: `m5tea.uk/ftdx5000`, a subdomain, or a dedicated domain?
