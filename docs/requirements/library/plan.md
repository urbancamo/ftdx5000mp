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

## SCU-17 USB Interface manual

- `scu-17` (1801R-ES, added 2026-12-12). The booklet serves many transceivers and repeats itself in Japanese; the
  owner chose the English pages that apply to the FTDX5000: printed pp. 1–4, 10–11 and 15–17, in eight hand-authored
  sections (PDF page = printed page + 2). `verify` is clean; one accepted finding (the page title and section heading
  "Introduction" are both printed).
- Drawings are figures. Alt text is not indexed, so settings and pin assignments that exist only in a drawing (switch
  S1001, jumper J1006, the PACKET and RTTY jacks) are also given as `transcribed` tables, which need a check by eye.
- Linked (`LINKED`) sparingly: its page reference, the RTTY and PSK modes, and the transceiver's PACKET and RTTY jacks
  at the head of the two pin tables. Its "USB" and "attenuator" are its own, suppressed in `links/exceptions.ts`.
- Headings with only a drawing under them (the SCU-21 wiring, the panel drawings) are indexed by their headings: the
  chunker was changed for this on 2026-12-12, which also added one heading of the operating manual and two of the
  SM-5000 manual.

## DMU-2000 manual

- `dmu-2000` (EAE96X105, added 2026-12-12). One booklet for the FT-2000, FT-950 and FTDX5000. The radios are woven
  through the text, so all 52 numbered pages are converted, the other radios' installation included (owner's decision).
  Pp. 19 and 29 are blank "Note" pages. 26 hand-authored sections; PDF page = printed page + 2.
- `verify` is clean. Accepted findings are chapter banners repeated on continuation pages, drawing labels, and text-layer
  artefacts of letter-spaced and side-by-side lines.
- The key reference table ([KEY1] to [KEY8] on each radio) is printed on most pages and kept each time.
- Linked, with many exceptions (`links/exceptions.ts`): the unit's own [POWER] and scope attenuators, the FT-950 and
  FT-2000 menu items and knobs, and "USB" the keyboard bus are not the transceiver's.
- The PDF is marked `copy:no` and is not offered for download.

## microHAM keyer manuals

- `micro-keyer-iii` (Version 1.2, 69 pages, 26 sections) and `micro-keyer-ii` (Version 8.0, 55 pages, 24 sections), added
  2026-12-13: the first publications that are not Yaesu's. Full text (owner's choice); PDF page = printed page. microHAM's
  permission is pending; the owner decided to publish meanwhile (`docs/CATALOG.md`).
- They are `official` sources (a maker's own manual), so in Ask they compete with Yaesu's text for the same places. The
  system prompt says that a keyer's settings and jacks are the keyer's, not the transceiver's.
- `verify` is clean. Accepted findings are pin and key numbers printed alone on a line, and side-by-side columns. Where a
  page is shared between two sections, each reports the other's words as missing.
- “1 <DEL> 5” in the keyboard sections is set as “1 ‹DEL› 5”, because content may hold nothing that looks like HTML.
- The MK II PDF's fonts are not embedded, so the page renders from `extract` show no bold; bold was checked against a
  macOS render (`sips`).
- Linked, never to themselves. Both are computer interfaces (`computer` in `LINKED`): “USB” links to the sideband mode
  only beside “LSB”. “electronic keyer”, the “CW” of the product name “CW Keyer” and an external “Antenna Tuner” are
  suppressed in `links/exceptions.ts`.

## VL-1000 amplifier manuals

- `vl-1000` (operating manual, 11 sections), `vp-1000` (power supply sheet, 2 sections) and `vl-1000-supplement`
  (service manual, E08979100), added 2026-12-13. All three PDFs are offered for download (owner's choice).
- The supplement's text sections are converted as usual. Its drawings are made by `manual-convert/src/supplement-drawings.ts`
  from the list in `sections.ts` (`VLSM_DRAWINGS`): titles given by hand, scanned pages cropped by hand.
- Parts lists: `parts.ts` reads both supplements, each with its own column positions. The amplifier's boards are
  `vl-1000-<unit>` in addresses, because it has boards of the same names as the transceiver's. Its lists give no grid
  square, so its layout drawings are shown whole.
- Not transcribed, shown as printed: the VP-1000 supply boards PB1 and PB2 (scans) and the ANT-SW, Connector, Jack and
  Filter unit parts lists (drawn as outlines). Their parts cannot be looked up.
- Linked with `itself: 'accessory/vl-1000'`.

## DMU-2000 Technical Supplement

- `dmu-2000-supplement` (EAE96X90A, added 2026-12-26). The PDF is offered for download (owner's choice).
- One text section (p. 1). Its drawings come from `supplement-drawings.ts` (`DMUSM_DRAWINGS`), which now makes both
  this and the VL-1000 supplement's. The download stamp on our copy is left out of the drawings (`STAMPS`).
- Its parts lists run on from page to page, each board headed `*** MEMORY-UNIT ***`: `parts.ts` reads them with
  `parseRunningPage`. Boards are `dmu-2000-<unit>` in addresses. No grid squares are given.
- `verify` reports as missing only drawing labels and, on p. 1, the cover's title block and company addresses.
  The exploded view's part numbers and screw list are in its drawing only, so search does not find them.
- Not in `LINKED`: its little text names nothing on the transceiver.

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
