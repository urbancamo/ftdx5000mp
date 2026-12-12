---
name: integrate-manual
description: Use when adding a new manual, instruction book, reference, service document or brochure PDF to the FTDX5000 library, when a new PDF appears in docs/assets, when replacing a publication with a newer edition, or when resuming a part-finished conversion (accessory manuals such as SCU-17 or DMU-2000).
---

# Integrating a new manual

A publication is data plus two registry entries: the site, search and Ask pick it up with no code of their own. The
work is in making the text **exactly Yaesu's**. `CLAUDE.md` rules (attribution, fidelity, no HTML) apply throughout.

Paths below are from the repository root. `<id>` is the publication id, e.g. `station-monitor`.

## Stop and ask the owner

| Before | Why |
|---|---|
| Converting | The repository is **public**: committing the PDF or its text publishes it. Quote the copyright notice and any `copy:no`, and ask. An earlier yes covers only that publication. |
| Offering the PDF for download | A separate decision from showing the converted text. |
| `pnpm release`, `syncLibrary --prod` | Changes the live site. |

Also ask when the publisher or edition is unclear, or the document covers other radios too (which parts to include?).

## 1. Check the file

```bash
cd docs/assets
file X.pdf                  # must say "PDF document": a failed download saves an HTML error page as .pdf
pdfinfo X.pdf               # page count; "Encrypted: … copy:no"
pdftotext X.pdf - | wc -w   # near zero: no text layer
pdftotext -f 5 -l 5 -layout X.pdf -   # page number, running header, footer
git check-attr filter -- X.pdf        # must be lfs (the pattern is lower-case .pdf)
```

Read the cover and the back cover. **Look for its edition code in `docs/CATALOG.md`**: a new file is often one already
there. Same code and page count: compare the text page by page, and convert the catalogued file, not a second copy.

With no text layer, `verify` cannot protect the wording: say so and agree an
approach before converting.

## 2. Catalogue

Add the row and per-source note to `docs/CATALOG.md` (its "Adding a source" list): ID, title, publisher **as the
copyright line prints it** (Vertex Standard is not rewritten as Yaesu), edition code, date, pages, copyright notice,
text layer, the exact *Attribution* line. Nothing is converted before this.

## 3. Register

Both entries and the first content go in the same commit: a test requires the content folders to equal the registry.

- `packages/library/src/publications.ts` → `PUBLICATIONS`: `id`, `catalogId`, `title`, `shortTitle`, `edition`, `year`,
  `publisher`, `description`. Order here is the site's order.
- `packages/manual-convert/src/publications.ts` → `PDF_PUBLICATIONS`:
  - `printedOffset`: PDF page − printed page. Check it on a page near each end.
  - `furniture`: regexes for running footers and headers.
  - `runningHeader: false` if the first line of a page is content. The default drops it.
  - `symbols`: private-use characters in the text layer mapped to what prints.
- `packages/manual-convert/src/sections.ts` → a `<XX>_SECTIONS` list: `slug`, `title`, `path`, `printed: [from, to]`,
  following the contents page or headings. Cover every printed page, or note in the catalogue why one is left out.
  **`build-index` silently omits a JSON file whose slug is not listed here.**

## 4. Convert

```bash
pnpm --filter @ftdx5000/manual-convert extract <id>   # text and 150 dpi renders in work/<id>/pages/
```

For each section, read **both** the page image and its `.txt`, then write `packages/library/content/<id>/<slug>.json`.
Copy the shape of `content/station-monitor/installation.json`; the types are `ManualSection`
(`packages/library/src/types.ts`) and `Block` (`packages/corpus/src/types.ts`).

- `attribution.title` is `"<shortTitle> — <section title>"`; `container.title` is `"<title> (<edition>)"`.
- `reviewed: false`. Every block has a `page` that is in `pages`. Heading ids are unique kebab-case, never `page-N`.
- Wording, typos and odd numbering stay as printed. Add no heading or caption the page does not print.
  Suspected errors go in `docs/requirements/convert-manual/errata.md`, or an attributed note (`by`).
- Controls `**[MENU]**`, display icons as `` `code` ``, callouts as printed (①; above 50, `〔51〕`).
- Text read from a drawing: `transcribed: true`.
- **Figure alt text is not searched or given to Ask.** A setting, pin or wiring detail printed only in a drawing also
  needs a `transcribed` table.
- **Parse tables, don't retype them** (`menu-table.ts`, `cat-tables.ts` are the examples).
- Figures: `figures` maps `src` → `{page, box:[x0,y0,x1,y1]}` in PDF points, top-left origin (points = pixels on the
  150 dpi render × 0.48). Each needs a figure block with real alt text that lists the drawing's printed labels.

Parts lists, schematics and board layouts are not ordinary prose: see `parts.ts`, `layouts.ts`, `diagrams.ts` and
`docs/requirements/convert-manual/service-manual-plan.md`.

A reviewed section is never overwritten; show a diff.

## 5. Verify and look

```bash
pnpm --filter @ftdx5000/manual-convert crop <id>
pnpm --filter @ftdx5000/manual-convert verify <id>
node packages/manual-convert/src/preview.ts <id>   # work/<id>/preview/index.html
```

Spell `<id>` exactly: an unrecognised one is taken as a section slug. Page numbers reported `missing` mean
`furniture` needs a pattern: a footer can reach the text layer as two lines.

| `verify` says | Do |
|---|---|
| invented | Fix our text. |
| out of sequence | Compare with the page image. Only a proven text-layer artefact goes in the section's `accepted`, copied exactly as printed. |
| missing | Add the content, or put drawing labels in the alt text. `missing:<word>` in `accepted` only after checking the page. |
| transcribed | List these for the owner to check by eye. |

Done means no invented or out-of-sequence findings, every `missing` word explained, table cells checked against the
page, and each figure crop looked at.

## 6. Wire in

```bash
pnpm --filter @ftdx5000/manual-convert build-index
pnpm check
```

Only when it applies:

| If | Then |
|---|---|
| It repeats facts another publication states better | Set `defersTo` on those sections. |
| The owner wants the PDF offered | `Publication.pdf`, the list in `apps/web/scripts/sync-figures.mjs`, and a `!` line in `.vercelignore`. |
| It suits the home page | `QUICK` in `apps/web/src/pages/HomePage.tsx`; panel hotspots in `apps/web/src/home/frontPanelData.ts`. |

Try it, from `apps/web`: `npx convex dev --once`, `npx convex run ingest:syncLibrary` (dev), then `pnpm dev`. Check a
section page, a search, and one Ask question whose citation lands on the right page. A heading with only a drawing under it is found by its heading alone: the words in the drawing are not searched.

## Links

Names in a publication's text link to what they are **on the transceiver**, and only for publications in `LINKED`
(`manual-convert/src/links/record.ts`). A missing link is better than a wrong one. Add the publication (with `itself:
'accessory/<id>'` if it describes an accessory: that holds back its own jacks), then:

```bash
pnpm --filter @ftdx5000/manual-convert build-links
```

Read **every** `+` line it prints for the publication, against the sentence it is in: "is this the transceiver's thing
here?" Expect words that mean something else in an accessory's booklet: in the SCU-17's, "USB" matched the sideband
mode and its own "attenuator" matched ATT. There should be no `-` lines for other publications.

| Problem | Fix, in `manual-convert/src/links/` |
|---|---|
| Wrong link | `exceptions.ts`: section, exact words, reason. One that matches nothing stops the build. |
| A bare jack name in a table header or cell | The category's `fixed` hook (`connectors.ts`); a name in prose needs "jack" after it. |
| A new accessory **named by other publications** | Add it to `ACCESSORIES` (`accessories.ts`) so it gets a page. Its `at` resolves only in the operating manual. |

Then add a `describe` to `record.test.ts` listing the publication's links exactly, so a later rule change cannot add a
wrong one unseen. Page references ("see page 15") need nothing more, and go to the publication's own pages.

## 7. Record

In the same change: the catalogue status, `docs/requirements/library/plan.md` (what was converted and its quirks), the
publication list in `CLAUDE.md`, `docs/HANDOVER.md` (awaiting human review). Commit when asked.

Releasing, when the owner asks: `docs/deployment/README.md`, then `syncLibrary --prod` and
`embeddings:embedMissing --prod` until it reports 0.
