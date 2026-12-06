# Manual conversion — status

Updated: 2026-12-06 · Branch: `manual-conversion-trial` · Earlier trial: [`trial-report.md`](trial-report.md)

## Coverage

All **58 sections** of the operating manual are converted into `packages/library/content/operating-manual/` (section map:
`packages/manual-convert/src/sections.ts`). Every printed page from 0 to 145 is covered except, deliberately:

| Pages | Why left out |
|---|---|
| 2–3 | Table of contents (the site has its own navigation) |
| 142–143 | Index (the site has search) |
| 5, 57, 137, 141 | Blank “Note” pages |

Every section passes `verify`: no invented words, every block in sequence with the PDF, keyed tables checked row by row
(the full menu table, specifications, accessories and others), and all PDF words accounted for. `pnpm check` runs the
verifier with the typecheck and tests (content tests cover all 58 sections).

## What still needs a person

1. **Review** each section in the preview (`node packages/manual-convert/src/preview.ts`, then open
   `packages/manual-convert/work/preview/index.html`) and set `"reviewed": true`. Nothing is marked reviewed yet.
2. **Blocks marked `transcribed`** (read from drawings, so not checked automatically): the connector pinout tables
   (p. 15), the text-to-CW-code table (p. 97), and chapter-title headings that only appear as page headers
   (PMS, Packet, RTTY, PSK, Miscellaneous AFSK).
3. **Accepted verifier findings**: 112 across the manual, each a text-layer artefact checked against the page image
   (words split around icons, letter-spaced text, repeated diagram labels, step numbers printed without a full stop).
   They are listed per section in its `accepted` field.
4. **Display icons** (`code` spans) are not in the PDF text layer; check them by eye.
5. **Suspected errata**: 20 items in [`errata.md`](errata.md). The text is reproduced as printed; each can become an
   attributed note once confirmed on a radio.

## Conventions settled during conversion

- Callout numbers as printed: ①…㊿, then 〔51〕…〔81〕 (Unicode has no circled numbers above 50).
- Arrow buttons as printed: **[A►M]**, **[M►A]**, **[A⇆B]**, **[▼(DOWN)]**/**[▲(UP)]**, **[◄]**/**[►]**.
- Prosigns with an overbar (S̅N̅); reference marks ※ and footnote superscripts (COLOR¹).
- No headings or captions that the manual does not print; page-header chapter titles used as headings are marked
  `transcribed`.
- Small decorative insets (button close-ups beside steps) are left out; every labelled drawing is kept with alt text that
  includes its labels.


## CAT Operation Reference Book (added 2026-12-06)

All **8 sections** (printed pp. 1–18) are converted into `packages/library/content/cat-reference/`: 98 commands, the
CTCSS tone chart and the EX menu Tables 1–3. `verify` is clean, with reading-order findings checked and accepted. Not
yet reviewed by a person. See [`../library/plan.md`](../library/plan.md).
