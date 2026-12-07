# Library: more than one publication

Requested 2026-12-06 by the owner: convert the CAT manual the same way as the operating manual, add it to the vector
database, and reposition the site as an **FTDX5000MP information repository** where the manuals are options to read in
full and search runs across both. More material will be added the same way, so the mechanism must be extensible. Also:
use the high-resolution photograph in `docs/assets`, with a clickable front panel that gives a short description of a
feature and opens out to what the manual says about it.

## Requirements

1. **The CAT reference** (`cat` in the catalogue) is converted to the same standard as the operating manual: wording as
   printed, printed page numbers kept, `verify` clean (checked findings recorded as `accepted`), tables cell by cell,
   drawings marked `transcribed`.
2. **A library of publications.** Each publication has a title, edition, year, publisher and description, and is
   readable in full at `/library/<publication>` with its own contents. Adding a publication is: catalogue it, register
   it, convert it, `build-index`, `syncLibrary`; no change to the web app, search or Ask.
3. **Search and Ask across the library.** Keyword search, vector search and Ask cover every publication. Search can be
   narrowed to one publication. Every result and citation names the publication (its title and edition) and links to
   the section and heading.
4. **Old links keep working:** `/manual/<slug>` redirects to `/library/operating-manual/<slug>`.
5. **Home page as the repository's front door:** what the site is, the library, Ask, search, and the front-panel
   explorer.
6. **Front-panel explorer:** the photograph with clickable controls: every control numbered in the operating manual's
   "Front Panel Controls and Switches" and every one on the SM-5000, each with its own highlight (inner and outer knobs
   separately, each key of a bank separately). Choosing one shows a one-line summary (site copy) and the manual's own
   text for that control, cited with its page, with links to the full section and to Ask. The photograph can be zoomed.
   Keyboard accessible; works on a phone.
7. Attribution, rate limits, spend cap and rendering rules in `CLAUDE.md` apply unchanged.
