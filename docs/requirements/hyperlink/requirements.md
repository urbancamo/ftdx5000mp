# Hyperlinking the reference material: requirements and design

Status: **approved by the owner on 2026-12-07**, including linking by name where the manual's numbers are wrong. The owner's brief is
[`../convert-manual/hyperlink.md`](../convert-manual/hyperlink.md). The plan for stage 1 is [`plan.md`](plan.md).
Stage 1 (menu items) was released in `v0.5.0` on 2026-12-07.
Stages 2–8 were released together in `v0.6.0` on 2026-12-07, by the owner's instruction ([stage 2](plan-stage-2.md),
[stages 3–8](plan-stages-3-8.md)).

## Intent

Make the reference material easier to move through. A reader who meets a name in the text (a menu item, a control, a
jack, an accessory, later a part) can see what the library holds about it, and go to one page that gathers it all.

## Goals

- Names in the **operating manual's** text become links.
- The **SM-5000 manual's** text too (added at the owner's request, 2026-12-07): what it names on the transceiver
  (controls, menu items, features, accessories) links as in the operating manual, and its page references go to its own
  pages. It does not link the SM-5000 to itself or its own switches, and a jack links only where the text says it is the
  transceiver's, since the monitor has jacks of the same names. A reference page names the manual of such a mention.
- The **SCU-17 manual's** text too (added at the owner's request, 2026-12-12): its page reference and what it names on
  the transceiver. Its own jacks, indicators, USB and audio attenuator are not linked.
- The **DMU-2000 manual's** text too (2026-12-12): what it names on the FTDX5000. The booklet also serves the FT-2000 and
  FT-950, so their menu items and knobs are not linked, nor are the unit's own switches and attenuators.
- The **Technical Supplement's** sections too (owner's request, 2026-12-07), mostly the alignment procedures'
  controls. Its alignment parameters, and names the transceiver has no control for ([FLT], [SUB(VFO-B)]), are not linked.
- Names in headings link too (owner's request, 2026-12-07), including the heading of a thing's own description, so
  each description leads to the page that gathers the rest. The words under that heading are still not linked.
- Hovering or focusing a link shows a short summary of what is available; following it opens a page for that thing.
- That page gathers what the publications say about it, each piece cited and linked to its source.
- Every link the site makes can be listed and reviewed before readers see it.

## Not now

- **Schematics**: parked as a future feature (owner, 2026-12-07).
- Links in the text of the CAT reference, and in the parts lists (part references, the last category, are the exception).
- Links in search results, Ask answers or the front-panel explorer.

## It has failed if

- A link leads to the wrong thing. A missing link is better than a wrong one.
- Pages become hard to read for the number of links.
- Yaesu's wording is changed, or anything is shown without saying where it came from.

## Categories, in the order built

| Stage | Category | About how many mentions | The link leads to |
|---|---|---|---|
| 1 | Menu items (`143 TUN DIAL STP`) | 260 | The item's own description (all 177 have a heading) and its row in the menu list |
| 2 | Page references (“See page 122”) | 66 | Where that printed page begins; no summary or gathered page. Every reference is linked |
| 3 | Controls and switches | 950 | The control's description in the front-panel or other sections |
| 4 | Connectors and jacks | 65 | Rear-panel and front-panel descriptions and pinouts |
| 5 | Accessories (FH-2, DMU-2000, …) | 80 | What the publications say about the accessory |
| 6 | Features (AGC, VRF, CLAR, …) | 600 | How it is used, with its controls and menu items |
| 7 | Display indications | 130 | What the indication means |
| 8 | Modes (CW, FM, RTTY, …) | 750 | An overview of the mode |
| 9 | Part references (service manual) | 150 | The part's details, board square and the procedures naming it |

As built, links number: menu 416, page 69, controls 930, connectors 54, indications 86, accessories 59, features 135,
modes 96 (about 3.5 per 100 words of running text). A control or other thing described twice (VFO-A and VFO-B, a
pinout) has one page showing each description.

CAT commands are not links in the text. From stage 3, a gathered page for a control or menu item also lists the
matching command from the CAT reference. Each pairing is entered and checked by hand.

Counts are rough pattern matches. Each stage is released on its own, and is useful without the later ones.

## What the reader gets

- **In the text:** a quiet underline, distinct from ordinary links. **Every mention** is linked, so that a name
  without a link means something (owner, 2026-12-07; until `v0.6.0` only the first under each heading was). Features and
  modes are ordinary words, so they are linked once per section, and never in tables, to keep pages readable. No links in headings, in a thing's own description, or inside another link. In a list of menu items, each
  row's own item is linked.
- **Summary:** the thing's name, which kinds of information exist, and how many sections mention it. It opens on hover
  and on keyboard focus, and closes with Escape. On touch screens, where there is no hover, the first tap opens the
  summary and the summary holds the way on. Screen readers hear a site note with the link itself; a summary shown by
  hover or focus is hidden from them and out of the Tab order (following the link gives the same), one opened by a tap
  is not.
- **Coming back:** Back returns to the place the reader left, and figures hold their space while loading so that a jump
  to a page or heading stays put.
- **Gathered page** (`/ref/<category>/<id>`): the manual's own description (excerpted, cited and linked), other facts
  from any publication (menu values and default, pinouts, CAT command, each cited), and every section that mentions it.
  The site adds headings that organise the page, and no claims of its own.

## Where the manual disagrees with itself

The manual has slips that matter here. It prints “menu item 142 TUN DIAL STP”, but 142 is `SCP 50.0 FIX` and
`TUN DIAL STP` is 143. In the equaliser items (152–168) it gives numbers one lower than the item it names.

**Agreed:** where a printed number and name disagree and the name
matches exactly one item, link to the item **named**, and say so in the summary: “The manual prints 142; the item with
this name is 143 (site note).” Where neither can be trusted, make no link. The printed text is never altered.

Spelling differences where the number is right (`170 TGEN BAIS` for `TGEN BIAS`, `143 TUN DIAL STEP` for `TUN DIAL STP`,
`151 TUNE MY BAND` for `TUN MY BAND`) are listed as accepted spellings and linked without a note. A frequency such as
“100 MHz” is not a menu item.

## Approaches considered

- **A. Find the links while a page is drawn.** Least to build and nothing to regenerate, but a wrong link shows only
  when someone opens that page, and “mentioned in” needs every section searched.
- **B. Work the links out beforehand (chosen by the owner).** A build step records every link. The list can be reviewed
  and compared between runs, mistakes are fixed in a short exceptions list, and the same record gives each gathered
  page its mentions.
- Rejected: writing link markup into the content files. They must match Yaesu's text, and reviewed sections are not to
  be overwritten.

## How it works

- **Catalogue:** the things that can be linked, per category: id, name, the spellings that refer to it, and where its
  information is (section and heading anchor). Derived from the content where it can be (menu items, headings, page
  numbers), written by hand where it cannot.
- **Link record:** generated from the content and the catalogue: for each section, which block, which characters, which
  thing. Generated files are never edited; the content files are not touched.
- **Exceptions:** a hand-written list to suppress or redirect particular mentions, each with its reason. An exception
  that no longer matches anything stops the build.
- **Report:** the build prints what it linked per category, what looked like a reference but was left alone and why, and
  what changed since the last run.
- **Display:** the site draws links from the record. If the record does not fit the text (stale), it draws plain text.
- The catalogue and record are source-agnostic data (a category, an id, a target), so community content can use them
  later without redesign.

## Checks

- Every target (section and anchor) exists. Every recorded range reads as the text it was made from.
- Menu links agree in number and name with their target, or have a stated reason.
- A sample of each new category is read through by the owner before its release.

## Constraints

CLAUDE.md applies: attribution on everything, Yaesu's wording unchanged, no raw HTML (links are elements the app
creates), source-agnostic core, `pnpm check` before committing, release only with the owner's say-so. No paid API is
needed.

## Left to the builder

Where the build step and generated files live; the exact look of the underline and summary; URL ids; how the summary
is positioned; which packages hold the types; test layout.
