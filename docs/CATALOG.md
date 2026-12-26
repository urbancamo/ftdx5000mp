# Source catalogue

Every source this project uses or plans to use, with its attribution. **A source must be listed here before any of
its content is converted, indexed or shown.** Each entry's *Attribution* line is what the site displays when citing it.

Status values: **in use** (content converted or indexed) · **planned** (agreed, not started) · **candidate**
(to be confirmed: existence, terms, or permission) · **reference only** (for us to consult, not to republish).

## Reference documents in `docs/assets/`

All PDFs and images in `docs/assets/` are stored with Git LFS.

| ID | Title | Publisher / author | Edition / code | Date | Pages | File |
|---|---|---|---|---|---|---|
| `om` | FTDX5000 Series Operating Manual (HF/50 MHz Transceiver) | Yaesu Musen Co., Ltd. | EH036H207 | © 2013 | 148 | [`FTDX5000_OM_ENG_EH036H207.pdf`](assets/FTDX5000_OM_ENG_EH036H207.pdf) |
| `cat` | FTDX5000 Series CAT Operation Reference Book | Yaesu Musen Co., Ltd. | 1907-D | © 2019 | 20 | [`FTDX5000_CAT_OM_ENG_1907-D.pdf`](assets/FTDX5000_CAT_OM_ENG_1907-D.pdf) |
| `sm5000` | SM-5000 Station Monitor Operating Manual | Vertex Standard Co., Ltd. (Yaesu) | EAG02X104 (V2-1) | © 2011 | 8 | [`SM-5000_OM_ENG_EAG02X104_V2-1.pdf`](assets/SM-5000_OM_ENG_EAG02X104_V2-1.pdf) |
| `ts` | FTDX5000 Series Technical Supplement (service manual) | Vertex Standard Co., Ltd. (Yaesu) | EH036H90C | © 2011 | 282 | [`yaesu_ftdx5000_sm.pdf`](assets/yaesu_ftdx5000_sm.pdf) |
| `scu17` | SCU-17 USB Interface Unit Instruction Manual | Yaesu Musen Co., Ltd. | EAK21X704, 1801R-ES | 2018 | 36 | [`SCU-17_EAK21X704_1801R-ES.pdf`](assets/SCU-17_EAK21X704_1801R-ES.pdf) |
| `dmu2000` | DMU-2000 Data Management Unit Operating Manual | Vertex Standard Co., Ltd. | EAE96X105 | © 2010 | 56 | [`DMU-2000_USA_EXP_OM_ENG_EAE96X105.pdf`](assets/DMU-2000_USA_EXP_OM_ENG_EAE96X105.pdf) |
| `dmu2000sm` | DMU-2000 Data Management Unit Technical Supplement (service manual) | Vertex Standard Co., Ltd. | EAE96X90A | © 2006 | 21 | [`FT-2000_DMU-2000_serv_2006.pdf`](assets/FT-2000_DMU-2000_serv_2006.pdf) |
| `mk3` | micro KEYER III manual | microHAM | Version 1.2 | © 2025 | 69 | [`MK3_English_Manual.pdf`](assets/MK3_English_Manual.pdf) |
| `mk2` | microKEYER II manual | microHAM | Version 8.0 | © 2016 (1 March 2016) | 55 | [`MK2_English_Manual.pdf`](assets/MK2_English_Manual.pdf) |
| `vl1000` | VL-1000 Linear Amplifier Operating Manual | Yaesu Musen Co., Ltd. | E08971000 (9708B-0K) | © 1997 | 18 | [`vl1000um.pdf`](assets/vl1000um.pdf) |
| `vp1000` | VP-1000 AC Power Supply instruction sheet | Vertex Standard Co., Ltd. | E09101002 | none printed (file date 2006) | 2 (A3) | [`vp1000um.pdf`](assets/vp1000um.pdf) |
| `vl1000sm` | VL-1000 Technical Supplement (service manual, includes VP-1000) | Vertex Standard Co., Ltd. | E08979100 | © 2004 | 132 | [`vl1000_vp1000sm.pdf`](assets/vl1000_vp1000sm.pdf) |
| `brochure` | FTDX5000 Series brochure (“The Answer …”) | Yaesu / Vertex Standard Co., Ltd. | — | 2010 (file date) | 16 | [`FTDX5000 Brochure.pdf`](assets/FTDX5000%20Brochure.pdf) |
| `photo-front` | FTDX5000 with SM-5000, front view (photograph) | Unknown, probably a Yaesu press image | — | 2009-12-03 (EXIF) | — | [`FTDX5000Front_Detail2.JPG`](assets/FTDX5000Front_Detail2.JPG) |

### Per-source notes

**`om` — Operating Manual.** *Status: in use: fully converted (58 sections, `packages/library/content/operating-manual`), reviewed by the owner 2026-12-13.* The primary source: the basis of the site.
Text layer is clean; PDF page = printed page + 2. Back cover: “Copyright 2013 YAESU MUSEN CO., LTD. All rights reserved.
No portion of this manual may be reproduced without the permission of YAESU MUSEN CO., LTD.”
Attribution: *Yaesu Musen Co., Ltd., FTDX5000 Series Operating Manual (EH036H207), p. N.*

**`cat` — CAT Operation Reference Book.** *Status: in use: fully converted (8 sections,
`packages/library/content/cat-reference`), reviewed by the owner 2026-12-13.* The computer-control command set (CAT commands,
parameters, answers). Text layer present (~11,000 words); PDF page = printed page + 1. The command grids are read from
word positions (`packages/manual-convert/src/cat-tables.ts`); a few parameter notes laid out side by side are read by
eye (`HAND_NOTES`) and still word-checked. Some characters are set in a symbol font (`}`, `_`, `↔`), mapped back in
`publications.ts`. Yaesu's spellings (“ENCORDER”, “POWER SWITH”, “Managemnt”) are kept. Back cover carries the same Yaesu copyright notice (2019).
Attribution: *Yaesu Musen Co., Ltd., FTDX5000 Series CAT Operation Reference Book (1907-D), p. N.*

**`sm5000` — SM-5000 Station Monitor manual.** *Status: in use: fully converted (5 sections,
`packages/library/content/station-monitor`), reviewed by the owner 2026-12-13.* The optional station monitor (spectrum display,
speakers), referenced by the operating manual (e.g. menu item 011 DISP DIM ELCD). Text layer present (~3,000 words);
PDF page = printed page (footer `-N-`, no running header, so `runningHeader: false`). Connection and panel drawings
are figures with their labels in the alt text (panel callouts `transcribed`). Printed quirks kept: the LBWS procedure
numbers its steps 1, 2, 4, 5, 6; “The Audio Mute feature be particularly useful”; “low base sound quality”. The
letter-spaced “FTDX5000” in one note and the spaced edition code under the barcode (“E A G 0 2 X 1 0 4”) are accepted
`verify` findings. The copyright line reads “Copyright 2011 VERTEX STANDARD CO., LTD.”; credited as printed, to Vertex
Standard (Yaesu's company name then; owner's decision 2026-12-06), linking to Yaesu.
Attribution: *Vertex Standard Co., Ltd., SM-5000 Station Monitor Operating Manual (EAG02X104), p. N.*

**`ts` — Technical Supplement.** *Status: published, with the PDF offered for download (owner's decision,
2026-12-07).* Converted:
introduction, specifications (the operating manual's take precedence), exploded views, block, connection and circuit
diagrams, alignment, parts lists, parts-layout drawings;
reviewed by the owner 2026-12-13 (see `requirements/convert-manual/service-manual-plan.md`). The
service manual: specifications, exploded views, diagrams, alignment, and per board unit its schematics, parts layouts
and parts lists. PDF page = the page number we cite (its own labels restart per chapter, e.g. “ALIGNMENT-1”). The
parts lists have a text layer; the drawings' labels are line strokes with none. **The PDF is marked as not allowing
copying** (`pdfinfo`: `copy:no`), and the repository is public: the owner decided on 2026-12-07 to publish both the file
and what was converted from it. No tool's restriction override is used.
Attribution: *Vertex Standard Co., Ltd., FTDX5000 Series Technical Supplement (EH036H90C), p. N.*

**`scu17` — SCU-17 USB Interface Unit manual.** *Status: in use: the FTDX5000-relevant English pages converted
(`packages/library/content/scu-17`), reviewed by the owner 2026-12-13. Owner's decision to convert, 2026-12-12.* USB interface used
for CAT control and digital-mode audio with the FTDX5000. Text layer present; PDF page = printed page + 2. Converted:
printed pp. 1–4, 10–11 and 15–17. Left out (owner's choice): pp. 5–9 and 12–14 (wiring for other transceivers) and
pp. 18–32 (the Japanese text). Back cover: “Copyright 2018 YAESU MUSEN CO., LTD. All rights reserved. No portion of
this manual may be reproduced without the permission of YAESU MUSEN CO., LTD.” The PDF is not offered for download.
Attribution: *Yaesu Musen Co., Ltd., SCU-17 USB Interface Unit Instruction Manual (1801R-ES), p. N.*

**`dmu2000` — DMU-2000 Data Management Unit manual.** *Status: in use: converted
(`packages/library/content/dmu-2000`), reviewed by the owner 2026-12-13. Owner's decision to convert, 2026-12-12.* The unit and
external monitor shared by the FT-2000, FT-950 and FTDX5000; the text covers all three. Text layer present; PDF page =
printed page + 2. Converted: all 52 numbered pages, including installation in the FT-2000 and FT-950 (owner's choice). Pp. 19 and 29 are blank “Note” pages and have no section. **The PDF is marked as not allowing copying** (`pdfinfo`: `copy:no`) and the repository is
public. Back cover: “Copyright 2010 VERTEX STANDARD CO., LTD. All rights reserved. No portion of this manual may be
reproduced without the permission of VERTEX STANDARD CO., LTD.” No tool's restriction override is used. The PDF is not
offered for download.
Attribution: *Vertex Standard Co., Ltd., DMU-2000 Data Management Unit Operating Manual (EAE96X105), p. N.*

**`mk3`, `mk2` — microHAM micro KEYER III and microKEYER II manuals.** *Status: in use: converted in full 2026-12-13 (MK III: 26 sections; MK II: 24), not yet reviewed.* The first publications in the
library that are not Yaesu's: station interfaces (CAT, FSK, CW, PTT and audio) made by microHAM, used with the FTDX5000
and many other radios. Text layer present. Every page reads “microHAM © 2025 All rights reserved” (MK III) or “microHAM
© 2016 All rights reserved” (MK II), and the repository is public. **Permission: pending.** microHAM's permission has not yet
been confirmed. The owner decided on 2026-12-13 to publish meanwhile, in the public repository and on the live site.
Record here who gave it, when, how and on what conditions when it arrives; if it is refused, withdraw both manuals
(`docs/deployment/README.md`). Full text
converted (owner's choice). The PDFs are not offered for download.
Attribution: *microHAM, micro KEYER III manual (Version 1.2), p. N.* and *microHAM, microKEYER II manual (Version 8.0),
p. N.*

**`brochure` — Product brochure.** *Status: reference only (for now).* Marketing material from the Vertex Standard era:
feature overview, rear panel layout, specifications and options list. **No text layer** (text is outlined in the
artwork), so anything used must be transcribed and marked `transcribed`. Specifications here may differ from the
operating manual; the manual wins on any conflict.
Attribution: *Vertex Standard Co., Ltd. / Yaesu, FTDX5000 Series brochure (2010).*

**`photo-front` — Front-panel photograph.** *Status: in use (owner's request, 2026-12-06): the home page's
front-panel explorer (`apps/web/public/images/ftdx5000-front-*.jpg`, cropped and resized).* 4256 × 2107 photo of the
FTDX5000 with the SM-5000 on top. EXIF: Nikon D3, 2009-12-03, edited in Photoshop 7.0; no artist or copyright field.
**Provenance still to confirm** (likely a Yaesu press image); the caption says so.
Attribution: *believed to be a Yaesu product photograph (unconfirmed).*

**`vl1000` — VL-1000 Linear Amplifier manual.** *Status: in use.* The solid-state 1 kW linear amplifier
with its built-in antenna tuner. Text layer present (~6,000 words). PDF page 1 is the cover and PDF page N is printed
page N − 1. Back cover: “Copyright 1997 Yaesu Musen Co., Ltd. All rights reserved. No portion of this manual may be
reproduced without the permission of Yaesu Musen Co., Ltd.” Published, with the PDF offered for download, by the
owner's decision (2026-12-13).
Attribution: *Yaesu Musen Co., Ltd., VL-1000 Operating Manual (E08971000), p. N.*

**`vp1000` — VP-1000 AC Power Supply sheet.** *Status: in use.* The VL-1000's power supply: specifications,
supplied cables, installation, AC connections and circuit diagram, on two A3 pages (PDF pages are cited). Text layer
present (~700 words). **The PDF is marked as not allowing copying** (`pdfinfo`: `copy:no`). It prints no copyright
line, only Vertex Standard's addresses. Published, with the PDF offered for download, by the owner's decision
(2026-12-13).
Attribution: *Vertex Standard Co., Ltd., VP-1000 AC Power Supply (E09101002), p. N.*

**`vl1000sm` — VL-1000 Technical Supplement.** *Status: in use.* The service manual for the VL-1000 and
VP-1000: introduction, specifications, chip components, exploded views, alignment, block and interconnection diagrams,
and per unit its circuit diagram, parts layout and parts list. Its page labels restart per chapter (“3–1”, “5A-9”), so
PDF pages are cited. Text layer on pages 1–114 only; **pages 115–131 (the VP-1000 power supply units PB1 and PB2) are
scans**, and the parts lists on pages 96, 98, 108 and 113 (ANT-SW, Connector, Jack and Filter units) are drawn as
outlines with no text: all of these are shown as drawings, their rows not transcribed. Printed: “Copyright 2004 VERTEX STANDARD CO., LTD. All
rights reserved. No portion of this manual may be reproduced without the permission of VERTEX STANDARD CO., LTD.” The
PDF is marked as not allowing changes. Published, with the PDF offered for download, by the owner's decision
(2026-12-13).
Attribution: *Vertex Standard Co., Ltd., VL-1000 Technical Supplement (E08979100), p. N.*

**`dmu2000sm` — DMU-2000 Technical Supplement.** *Status: in use: converted 2026-12-26
(`packages/library/content/dmu-2000-supplement`), awaiting human review.* The service manual for the DMU-2000:
supplied parts, specifications, exploded view, connection and circuit diagrams, parts layouts and parts lists. Text
layer present; printed page = PDF page. Printed: “©2006 VERTEX STANDARD CO., LTD.” The PDF is marked as not allowing
copying or changes (`pdfinfo`: `copy:no`), and our copy carries a third party's stamp, “Downloaded by
RadioAmateur.EU”, on pages 1, 2, 4, 6, 11 and 15: it is kept out of the converted drawings but is in the PDF. The
repository is public; published, with the PDF offered for download, by the owner's decision (2026-12-26).
Attribution: *Vertex Standard Co., Ltd., DMU-2000 Technical Supplement (EAE96X90A), p. N.*

## Online sources

None of these have been checked yet. Each needs its URL, terms of use and (for forums) permission confirmed before it
moves from **candidate** to **planned**.

| ID | Source | What it adds | Status | Notes |
|---|---|---|---|---|
| `yaesu-web` | Yaesu's website, FTDX5000 product and support pages | Firmware updates, errata, manual revisions, FAQ | candidate | Find the current product/support URLs; record each downloaded file here as an asset. |
| `groupsio` | groups.io FTdx-5000 group, <https://groups.io/g/FTdx-5000> | Operating experience, CAT and software set-up, accessories, faults and fixes | in use | Access via the documented API, <https://groups.io/api> (ALPHA), with a member account’s API key; details in [`plan.md`](requirements/convert-manual/plan.md) §4.3. Requirements and plan: [`requirements/groupsio/`](requirements/groupsio/requirements.md). API access checked 2026-12-06: 965 topics, 6,497 messages; the member account can read the archive (`archives_visible`) but not download it, so the backfill pages through the API. Consent: the owner is seeking the moderators’ agreement and has instructed (2026-12-06) that work proceed on the assumption it will be given; record who agreed and any conditions here when it is. The owner reported on 2026-12-07 that permission has been granted; who gave it, how and on what conditions is **not yet recorded**. The group’s guidelines are not visible to the account: ask for them. Published on the production site by the owner’s instruction (2026-12-08): excerpts, generated summaries, search and Ask. Each post is attributed to its author (display name and call sign) and linked to the message. |
| `other-web` | Other web pages (reviews, mods, interfacing notes) | Supplementary material | candidate | Added one at a time, each with its own entry here. |

## Adding a source

1. Add a row (and a per-source note for documents) with ID, title, publisher or author, edition, date and location.
2. Record the copyright notice or terms of use, and whether we may quote, summarise or only link.
3. Give the exact *Attribution* line the site will show.
4. For files: put them in `docs/assets/` (Git LFS), and note whether there is a text layer.
5. Only then convert, ingest or index it. The `Document.attribution` of every converted piece must match this entry.
