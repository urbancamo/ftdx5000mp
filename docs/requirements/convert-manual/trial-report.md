# Conversion trial — report

Date: 2026-12-06 · Branch: `manual-conversion-trial` · Plan: [`plan.md`](plan.md) §3

## What was converted

Five sections chosen to cover each kind of content in the manual (the CAT command tables are not in this manual — they
are in the separate CAT reference book, catalogued as `cat` in [`docs/CATALOG.md`](../../CATALOG.md)):

| Section | Printed pp. | Content type | Verifier result |
|---|---|---|---|
| `installation-antenna-coax-grounding` | 8–9 | Prose, bulleted list, three drawings | 100% of 740 words; clean |
| `connector-pinouts` | 15 | Pin assignments drawn as graphics (no text layer) | 100% of 43 words; 13 pinout tables **transcribed**, need a check by eye |
| `front-panel-controls-1` | 16–17 | Panel drawing with callouts ①–⑬, Advice/Note boxes, block diagram | 100% of 1,062 words; clean |
| `cw-electronic-keyer` | 88–89 | Numbered procedure interrupted by Advice boxes, inset drawings | 100% of 630 words; 1 known text-layer artefact |
| `menu-mode-using` | 116–117 | Procedure, boxed reset procedure, menu table rows 001–051 | 100% of 735 words; every table row matches its printed line |

Output: `packages/manual/content/*.json` (one `ManualSection` each) and 10 figures in `packages/manual/content/figures/`.

## Pipeline as built (`packages/manual-convert`)

1. `extract` — per page: text layer and a 150 dpi render into `work/pages/` (gitignored).
2. **Structuring** — page image + text → corpus `Block`s. Done by Claude in-session for the trial (no API key in this
   environment); to be automated with the Anthropic API for the remaining ~140 pages.
3. `menu-table` — the menu table is parsed by machine from the PDF's layout text, not retyped.
4. `crop` — figures cut from the PDF at 200 dpi using the crop boxes stored in each section's `figures` map.
5. `verify` — checks each section against the PDF text layer:
   - **invented**: our words not in the PDF (should be empty);
   - **out of sequence**: within each block, words that don't line up with the PDF's word order (catches substitutions
     such as 3:1 → 2:1 that a word count misses); keyed tables are checked **row by row** instead;
   - **missing**: PDF words found nowhere in our text or alt text;
   - lists blocks marked `transcribed` for a human check.
   Tested by injecting errors: a changed number, a deleted sentence and two wrong menu defaults were all caught.
6. `preview` — `work/preview/index.html`: each section rendered beside its PDF pages, for review. Local only.

Tests: `packages/manual-convert/src/verify.test.ts` (checker and parser), `packages/manual/src/content.test.ts`
(every section: attribution, pages, unique heading ids, figures exist with alt text, no HTML).

## Findings

- **The text layer is reliable** for wording; the hard parts are structure and things drawn as graphics.
- **Drawn content has no text layer**: connector pin labels, circled callout numbers, display icons (`MONI`, `TUNER`,
  `KEYER`…), labels inside some drawings. Pin tables are marked `transcribed`; icons use the `code` convention; both are
  excluded from automatic checks and need a human eye.
- **Reading order of the text layer is not trustworthy** around inline icons and on multi-column pages, so order is
  checked per block, and tables against the layout text.
- **Tables should be parsed, not transcribed.** The menu parser plus the keyed row check is the strongest guarantee in
  the pipeline; the same approach fits the specifications pages and the CAT command tables.
- **No invented framing.** The verifier caught a figure caption, a table caption and a heading that are not in the
  manual; all were removed. Captions and headings appear only where the manual prints them.
- **Repeated running headers** (a subsection title reprinted at the top of the next page) are now recognised.
- **Figure crop boxes** were set by hand from the renders. For the full run, the structuring step should propose boxes
  and the preview makes them quick to check.
- Corpus model changes from the trial: `page` (printed page) instead of `pdfPage`; notes carry a `label` and may hold
  `items`; numbered lists take `start`; tables take `footnotes`; blocks may be `transcribed`; `\n` is a line break
  inside an item.

## Open issues

1. **Copyright.** The manual's back cover reads: “Copyright 2013 YAESU MUSEN CO., LTD. All rights reserved. No portion
   of this manual may be reproduced without the permission of YAESU MUSEN CO., LTD.” Republishing the converted text
   on a **public** site needs Yaesu's permission (or a different approach, e.g. a summary site that links to the PDF).
   The same notice is on the CAT reference book. This should be settled before anything goes public.
2. **API key** for automating the structuring step (`ANTHROPIC_API_KEY`), or continue converting in-session in batches.
3. Human review of the five sections (mark `reviewed: true` once checked); the pinout tables especially.
4. Inline insets in the keyer section (button close-ups beside the steps) were left out as decorative; confirm.

## Next steps

1. Review the five sections in the preview; adjust conventions if anything reads wrongly.
2. Build the full section map from the table of contents (pp. 2–3) into `sections.ts`.
3. Automate structuring with the API (structured outputs → `Block[]` + figure boxes), then run section by section,
   verify, preview, review.
4. Extend the table parser to the rest of the menu (pp. 118–120) and the specifications (pp. 138–139).
