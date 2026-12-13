# Plan: the service manual (Technical Supplement, EH036H90C)

Requirements: [service-manual.md](service-manual.md). Source entry: `ts` in [CATALOG.md](../../CATALOG.md).

**Published** by the owner's decision (2026-12-07): the converted sections, parts lists, drawings and the PDF itself,
on the site and in the public repository. The PDF is © Vertex Standard and marked as not to be copied; text was read
with `pdftotext` and pages rendered with poppler, with no PDF restriction overridden (`pdftohtml` refuses the file, and
is not used). If the rights holder objects, remove the publication, the asset and `Publication.pdf`.

## Stage 1: text, parts, and the jump to a part's square

| Piece | State |
|---|---|
| Parts lists: 26 board units, 7,149 rows, each identical to a printed line | done |
| Parts-layout drawings: 57 images | done |
| Grid squares placed on 22 gridded drawings | done |
| Parts lookup, unit lists, part view with its square marked | done |
| Parts in search and Ask (each list is an ordinary `Document`) | done; not yet tried against a real deployment |
| Introduction (p. 1), Specifications (pp. 2–3) | done, reviewed by the owner 2026-12-13 |
| Alignment (pp. 17–44): nine sections, 14 figures | done, reviewed by the owner 2026-12-13 |
| Operating manual's specifications preferred over this one's | done; Ask not yet tried against a real deployment |
| PDF download (this manual only), from the publication page | done |

### How it works

- `manual-convert/src/parts.ts` → `library/content/technical-supplement/parts/<unit>.json`.
- `manual-convert/src/layouts.ts` → `…/layouts/` (images and `layouts.json`). Grid geometry comes from the drawings'
  green vector lines; the labelled extent of each grid is a hand table.
- `manual-convert/src/verify-grid.ts` OCRs each gridded drawing and checks that parts it can read lie in the square
  their list gives. Drawings with too little readable lettering (PA-B, VRF-A) were checked by eye.
- `manual-convert/src/alignment.ts` → `…/alignment-*.json`. The text comes from the PDF's own words and their
  positions, so no setting is retyped; figure boxes and the two charts with merged cells (pp. 39, 42) are hand tables
  there. Run `node src/alignment.ts` (it leaves reviewed sections alone), then `crop` and `verify`. One finding is
  accepted: the PDF stores the cells of the 27-04 row (p. 40) out of order.
- Printed slips are kept as printed (for example “Sub 3nd Local”, “05-04 M-RF6k” among the 06 parameters, “2304
  100F24”, “is reads”, “[MNU]”).
- Five places where the chapter appears to be wrong carry a “Site note” (owner's request, 2026-12-07): the `NOTES`
  table in `alignment.ts`. A note block with `by` names its author on the page and inside the indexed text, so search
  and Ask never present it as Yaesu's; `verify` does not compare it with the PDF.
- `build-index` writes `library/src/parts.generated.ts`. The web app loads it only when the parts pages need it.

### What the drawings do not give

- **LOCAL**: the list counts squares from the opposite corner to the printed letters. Its squares are fitted to the
  parts' positions, and the part page says so.
- **VRF (VFO-B) and TUNER**: the lists' squares run past the printed grids, so the drawing opens with no square marked.
  VRF appears to follow a finer, unprinted grid; TUNER fits no single rule.
- Other boards' unprinted or ungridded sides: no square, the drawing still opens.

### Differences from the operating manual's specifications

Supply voltage (AC 90–264 V), 3rd-order IMD power (100 W, not 200 W), no UK-only frequencies or output, and no limits
in brackets after conducted radiation. Each publication keeps its own wording, and **the operating manual takes
precedence** (owner's decision, 2026-12-07: it is more likely to be revised). The service manual's section carries
`defersTo` (a source-agnostic field on `Document`); the section page and search results say so with a link, and Ask
tells Claude which to prefer. Ask does not fetch the preferred section itself: if retrieval finds only this one,
Claude is told to say the operating manual takes precedence.

## Stage 2: the drawings (asked for 2026-12-07)

Every page not already on the site: the exploded views (pp. 5–12), the block and connection diagrams (pp. 13–16) and
the circuit diagrams of all 26 units. 28 sections, 52 drawings, about 23 MB. Each unit also has a parts layout section
(contents group “Parts Layouts”) showing the images the part pages already use, so they add nothing to the download; the
DVS unit's shows the page it shares with its circuit diagram. The exploded view is listed under “Mechanical Drawings”. What remains unconverted is blank pages
headed “Note” and the back cover; `library/src/supplement.test.ts` checks this.

- `manual-convert/src/diagrams.ts` (pages listed in `DIAGRAM_PAGES`, `sections.ts`) → `…/exploded-view.json`,
  `block-connection-diagrams.json`, `circuit-<unit>.json`, `layout-<unit>.json` and `figures/drawing-p*.png`. Each page is one picture under
  the titles it prints; the page's title and footer are cropped off. Black-and-white drawings are cut at 300 dpi in
  sixteen greys (needs ImageMagick as well as poppler); the exploded views at 200 dpi in colour.
- They are ordinary sections: contents, zoom viewer, search and Ask. A document made only of drawings is indexed by
  its headings (`chunkDocument`). Each unit's parts list links to its circuit diagram and parts layout.
- Not searchable: the lettering inside the drawings, including the small screw tables on the exploded views.

## Later stages (not agreed yet)

Finding each part on the schematics; exact positions on the boards; following connections (net list walking).
Plain OCR found 58% of the TRX unit's references on its schematics, with many false readings, so schematics need a
better method.
