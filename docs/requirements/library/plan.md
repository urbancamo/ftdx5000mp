# Library: plan and what was built

## Model

- `Document.collection` (required): the collection a document belongs to; for publications, the publication id.
  `Attribution.container` names the work a document is part of (`{ title: "<title> (<edition>)", url: "/library/<id>" }`)
  so citations can name it without knowing the source.
- `packages/library` (was `packages/manual`): `src/publications.ts` is the registry (`PUBLICATIONS`); content is
  `content/<id>/<slug>.json` with figures in `content/<id>/figures`. Section ids are `<id>/<slug>`; pages are
  `/library/<id>/<slug>`. `build-index` generates `LIBRARY` (everything) and the outline (metadata + lazy loaders).
- `packages/manual-convert/src/publications.ts`: per publication, the PDF, `printedOffset` (PDF page = printed +
  offset), page furniture to drop, symbol-font characters to map, and the section map. Every script takes
  `[publication] [slug…]`.

## CAT reference conversion

- Printed pp. 1–3 (overview and CAT jack, command format, command list) are authored by hand from the text layer; the
  command list's two printed halves are one table (its repeated header is an accepted finding).
- Pp. 4–18: `src/cat-tables.ts` reads each command from word positions: heading (`**XX** NAME`, anchor = code in lower
  case), the Set/Read/Answer grid as a table (position rows, then the characters under each position), and the parameter
  notes as paragraphs. Notes printed in sub-columns are read down the columns when their values run that way. Notes the
  parser cannot follow (DP, FR, LM, PB, RF, SH, TX) are in `HAND_NOTES`, read from the page by eye and still checked
  against the text layer. The CTCSS tone chart and the EX menu Tables 1–3 (177 rows) are parsed from the layout text.
  The byte layouts of menu items 017 and 151 are figures plus `transcribed` tables.
- Remaining `verify` findings are reading-order differences of the PDF text layer (side-by-side notes, heading order),
  each checked against the page and recorded as `accepted`.

## Station monitor manual

- The SM-5000 manual (8 printed pages, PDF page = printed page) is the third publication, `station-monitor`, authored by
  hand from the text layer in five sections: installation (p. 1), front and rear panels (p. 2), spectrum scope
  (pp. 3–5), audio and display settings (pp. 6–7), supplied option, reset and specifications (p. 8).
- Its pages have no running header, so `verify` keeps their first line (`runningHeader: false` in
  `manual-convert/src/publications.ts`).
- Drawings are figures; their printed labels are listed in the alt text, and the numbered panel callouts are
  `transcribed`. Printed step numbering is kept, including the LBWS procedure's missing step 3.

## Backend

- `documents` gain `collection`, `containerTitle`, `containerUrl`; `chunks` and `embeddings` gain `collection`, added to
  the search and vector index filter fields. The fields are optional only so rows from before the library stay valid
  until `syncLibrary` replaces them.
- `ingest:syncLibrary` (was `syncManual`) loads `LIBRARY`, removes documents no longer present (a few per mutation:
  each takes its chunks and vectors with it), then schedules `embeddings:embedMissing`.
- `search.search` takes an optional `collection`; hits carry `collection`, `containerTitle`, `containerUrl`.
- Ask passages carry the container; the document context sent to Claude names the publication, and the system prompt
  covers the CAT reference (give commands exactly as printed).

## Web

- Routes: `/` (home), `/library`, `/library/:pub`, `/library/:pub/:slug`, `/search?q=&in=<pub>`, `/ask?q=` (prefills,
  never sends), `/about`; `/manual/:slug` redirects.
- Sidebar: every publication; the one being read expands to its contents.
- Figures are served from `/library/<id>/figures/…` (`scripts/sync-figures.mjs`).
- Front-panel explorer (`src/home/`): the photo (`public/images/ftdx5000-front-2000.jpg`, cropped from
  `docs/assets/FTDX5000Front_Detail2.JPG`), shown in the same `ZoomView` as the board drawings. `frontPanelData.ts` has
  one hotspot per control, measured in pixels on the 2000×889 image, each pointing at an operating-manual or SM-5000
  manual section and heading; a knob is `round`, and the outer knob of a pair is a `ring` with the inner knob drawn on
  top. The panel shows the blocks under that heading (`excerpt`) with the publication and page. Tests check that every
  numbered control has a hotspot, every target heading exists, and no hotspot covers part of another.

## Release

Deploying the new schema is compatible with the old data (new fields optional). After `pnpm release minor`, run
`npx convex run ingest:syncLibrary --prod`: it replaces the `manual/…` documents with `operating-manual/…` and adds
`cat-reference/…`; re-embedding runs in the background under the Voyage rate limit (about 20 minutes without a payment
method on the Voyage account). Until it finishes, Ask falls back to keyword retrieval for chunks without vectors.
