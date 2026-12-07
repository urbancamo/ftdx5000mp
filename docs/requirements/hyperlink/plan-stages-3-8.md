# Hyperlinking, stages 3–8 (names) Implementation Plan

> Built together and released at the end, by the owner's instruction (2026-12-07). Design: [`requirements.md`](requirements.md).

**Goal:** controls, connectors, accessories, features, display indications and modes named in the operating manual are
links, each leading to a page that gathers what the manual (and, for controls and menu items, the CAT reference) says.

**Architecture:** one `Category` per kind in `manual-convert/src/links/`, with hand-written catalogues of names and home
headings; the record builder gains a few general rules; the site's summary and `/ref` page handle any category.

## Constraints

- A missing link is better than a wrong one; content files are untouched; menu (402) and page (69) links do not change.
- Every home anchor must exist, or the build stops.

## Rules

- **Controls** only as `[NAME]`. A name that is both a knob and a button needs the word that follows; otherwise no link.
  VFO-A/VFO-B twins are one entry with both descriptions. FH-2 and microphone keys are matched only where unambiguous.
- **Connectors** only as a name followed by “jack”, “connector” or “terminal”.
- **Indications** only as the manual's display icon (`code`) or a quoted name followed by “icon” or “indicator”.
- **Features and modes** once per section (not per heading), never in tables, menu lists, specifications or notices.
- Nothing inside a thing's own description (its heading and the headings under it).
- At one place, the longer match wins, then the order: menu, page, control, connector, indication, accessory, feature, mode.
- **CAT pairings** (controls and menu items) are entered by hand and checked against the command's heading.

## Tasks

1. Record builder: `also` places, own-description by heading chain, once-per-section, tables and sections excluded,
   links on display icons, longest match. Tests in `record.test.ts`.
2. Controls and CAT pairings. 3. Connectors, accessories, indications. 4. Features and modes.
5. Site: labels, summary and `/ref` page for every category; display icons can be links.
6. Read the links by category, check link density and the browser, documents, one fresh review, merge, release.
