# Hyperlinking, stage 1 (groundwork and menu items) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menu items named in the operating manual become links, with a summary on hover and a page gathering what the manual says about each.

**Architecture:** A build step in `manual-convert` reads the library, finds mentions and writes a link record and a catalogue as committed JSON under `packages/library/links/`. The web app loads them on demand and draws links over the unchanged text. Categories plug into one builder, so later stages add a category, not a redesign.

**Tech Stack:** TypeScript (Node 26 runs `.ts` directly), Vitest, React 19, React Router, plain CSS in `apps/web/src/styles.css`. No new dependencies.

**Spec:** [`requirements.md`](requirements.md) (approved by the owner 2026-12-07).

## Global Constraints

- Work on branch `hyperlinks`; commit per task; do not push, release or deploy without the owner's say-so.
- Content files under `packages/library/content/` are never modified.
- A missing link is better than a wrong one.
- Every mention is linked (changed in `v0.6.1`; first built as the first mention under each heading only). No links in headings, in a thing's own description, or in notes added by the site (`by`).
- Site note copy, exactly: `The manual prints 142; the item with this name is 143 (site note).` (numbers as applicable)
- Gathered page URL: `/ref/<category>/<id>`; entry key `<category>/<id>`, e.g. `menu/143`.
- No `dangerouslySetInnerHTML`. Everything gathered is cited (author, publication, page) and linked.
- Dynamic imports of JSON carry no `with { type: 'json' }` (the Vite dev server rejects them); static ones keep it.
- No Convex, search or Ask changes. `pnpm check` passes before the final commit.

## Review Focus

1. Numbers that are not menu items (“100 MHz”, “144 MHz transverter”, `#025 ~ 029`) get no link. Task 2.
2. A link record that no longer fits the text draws plain text, never a link over the wrong words. Task 4.
3. The record fails to load (network, a replaced deployment): the section still reads, without links. Task 4.
4. A hand-typed or old address (`/ref/menu/999`, `/ref/nothing/1`) shows Not found, not an endless Loading. Task 6.
5. On a narrow phone the summary stays on screen and the page does not scroll sideways. Task 7.

---

### Task 1: Link types and text positions (`corpus`)

**Files:**
- Create: `packages/corpus/src/links.ts`, `packages/corpus/src/links.test.ts`
- Modify: `packages/corpus/src/index.ts` (export them)

**Interfaces (produces):**

```ts
/** A place in the library. `heading` is the nearest heading's plain text. */
export interface Place { section: string; anchor: string | null; heading: string | null; page?: number }
export interface RefFact { label: string; value: string; at: Place }
export interface RefEntry { key: string; category: string; id: string; name: string; home: Place; facts: RefFact[]; mentions: Place[] }
/** `start`/`end` index `linkText(source)`; `text` is that slice, kept to detect a stale record. */
export interface LinkSpan { start: number; end: number; text: string; to: string; note?: string }
/** One section's links, keyed `<block index>:<slot>`. */
export type SectionLinks = Record<string, LinkSpan[]>;
export interface Slot { slot: string; text: Inline }
export function slotsOf(block: Block): Slot[];
export function linkText(src: Inline): string;
```

Slot names: `text`, `items.<i>`, `caption`, `header.<i>`, `rows.<r>.<c>`, `footnotes.<i>`. Headings, figures and notes with `by` have none.

- [ ] **Step 1: Write the failing tests**

```ts
it('reads inline text as the reader sees it', () => {
  expect(linkText('Menu item “**143 TUN DIAL STP**”.\nNext')).toBe('Menu item “143 TUN DIAL STP”.\nNext');
});
it('names every linkable slot and skips headings and site notes', () => {
  expect(slotsOf({ type: 'list', ordered: false, items: ['a', 'b'] })).toEqual([{ slot: 'items.0', text: 'a' }, { slot: 'items.1', text: 'b' }]);
  expect(slotsOf({ type: 'table', header: ['h'], rows: [['x']], footnotes: ['f'] }).map((s) => s.slot)).toEqual(['header.0', 'rows.0.0', 'footnotes.0']);
  expect(slotsOf({ type: 'heading', level: 2, id: 'a', text: 'A' })).toEqual([]);
  expect(slotsOf({ type: 'note', tone: 'note', text: 't', by: { author: { name: 'n' }, url: '/', title: 't' } })).toEqual([]);
});
```

- [ ] **Step 2:** `pnpm --filter @ftdx5000/corpus test` — FAIL, `./links.ts` not found.
- [ ] **Step 3:** Implement. `linkText` concatenates the leaves of `parseInline` (`text` and `code` contribute their text, `br` contributes `\n`).
- [ ] **Step 4:** Same command — PASS.
- [ ] **Step 5:** `git add packages/corpus && git commit -m "Add link types and text positions to the corpus"`

---

### Task 2: Find menu items (`manual-convert`)

**Files:**
- Create: `packages/manual-convert/src/links/types.ts`, `links/menu.ts`, `links/menu.test.ts`

**Interfaces:**
- Consumes: `ManualSection`, `RefEntry`, `linkText`.
- Produces:

```ts
// types.ts
export interface Found { start: number; end: number; to: string; note?: string }
export interface Skipped { text: string; reason: string }
export interface Category {
  id: string;                                   // 'menu'
  entries(sections: ManualSection[]): Omit<RefEntry, 'mentions'>[];
  find(plain: string, entries: Omit<RefEntry, 'mentions'>[]): { found: Found[]; skipped: Skipped[] };
}
// menu.ts
export const SPELLINGS: Record<string, string[]>; // { '143': ['TUN DIAL STEP'], '151': ['TUNE MY BAND'], '170': ['TGEN BAIS'] }
export const menu: Category;
```

Entries come from the operating manual's headings with id `menu-NNN` (`name` is the heading's plain text, e.g. `143 TUN DIAL STP`; `id` `143`). `facts` come from the item's row in the menu list tables (`menu-mode-using`, `menu-items-052-177`): `Group`, `Menu Function`, `Available Values`, `Default Setting`, values as plain text.

Matching rule, for each `(?<![\w.,#-])\d{3} ` in the text, comparing what follows with every item's names (heading name, menu-list name with `¹²` removed, `SPELLINGS`), longest match first, which must end at a non-alphanumeric:

1. a name of item NNN → link NNN;
2. else a name of exactly one other item MMM → link MMM with the site note;
3. else no link; report it if what follows looks like a menu name (`^[A-Z0-9]{3,4} [A-Z0-9]`).

The span covers number and name. `#\d{3}` is reported as skipped (`number without a name`).

- [ ] **Step 1: Write the failing tests** (entries built from `LIBRARY` of `@ftdx5000/library`)

```ts
const E = menu.entries(LIBRARY);
const to = (s: string) => menu.find(s, E).found.map((f) => [s.slice(f.start, f.end), f.to, f.note ?? null]);

it('has all 177 items, each with its menu-list facts', () => {
  expect(E).toHaveLength(177);
  expect(E.every((e) => e.facts.length === 4)).toBe(true);
  expect(E.find((e) => e.key === 'menu/143')).toMatchObject({ name: '143 TUN DIAL STP', home: { section: 'operating-manual/menu-groups-5', anchor: 'menu-143', page: 133 } });
});
it('gives no name to two items', () => { /* over all names of all entries: no duplicates between different keys */ });
it('links by number and name', () => {
  expect(to('via Menu item “143 TUN DIAL STP”.')).toEqual([['143 TUN DIAL STP', 'menu/143', null]]);
});
it('accepts known spellings, including the menu list’s own', () => {
  expect(to('“170 TGEN BAIS”')).toEqual([['170 TGEN BAIS', 'menu/170', null]]);
  expect(to('“143 TUN DIAL STEP”')[0]![1]).toBe('menu/143');
  expect(to('“151 TUNE MY BAND”')[0]![1]).toBe('menu/151');
  expect(to('043 GENE T DIAL')[0]![1]).toBe('menu/043');
});
it('follows the name where the printed number is wrong, and says so', () => {
  expect(to('“142 TUN DIAL STP”')).toEqual([['142 TUN DIAL STP', 'menu/143', 'The manual prints 142; the item with this name is 143 (site note).']]);
  expect(to('“152 TAUD EQ1 LVL” and “153 TAUD EQ1 BW”').map((r) => r[1])).toEqual(['menu/153', 'menu/154']);
});
it('leaves other numbers alone', () => {
  for (const s of ['set this menu to 100 MHz', 'a 144 MHz transverter', 'the 1290 / AUNO choice', 'step 100 Hz']) expect(to(s)).toEqual([]);
  expect(menu.find('Menu items (#025 ~ 029)', E).skipped).toEqual([{ text: '#025', reason: 'number without a name' }]);
});
```

- [ ] **Step 2:** `pnpm --filter @ftdx5000/manual-convert test` — FAIL, module not found.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command — PASS.
- [ ] **Step 5:** `git add packages/manual-convert/src/links && git commit -m "Find menu items in the operating manual's text"`

---

### Task 3: Record, report and generated files

**Files:**
- Create: `packages/manual-convert/src/links/record.ts`, `record.test.ts`, `exceptions.ts`, `packages/manual-convert/src/build-links.ts`, `packages/library/src/links.ts`, `packages/library/src/links.test.ts`
- Generate: `packages/library/links/entries.json`, `links/operating-manual/<slug>.json` (only sections with links), `links/report.txt`, `packages/library/src/links.generated.ts`
- Modify: `packages/library/package.json` (export `"./links"`), `packages/manual-convert/package.json` (script `"build-links": "node src/build-links.ts"`)

The generated JSON lives outside `content/`, because every `.json` in a publication folder is read as a section.

**Interfaces:**
- Consumes: `Category`, `menu`, `slotsOf`, `linkText`.
- Produces:

```ts
// exceptions.ts
export interface Exception { section: string; text: string; action: 'suppress' | { to: string }; reason: string }
export const EXCEPTIONS: Exception[];          // starts empty
// record.ts
export interface LinkBuild { entries: RefEntry[]; sections: Record<string, SectionLinks>; report: string[]; skipped: string[] }
export function buildLinks(sections: ManualSection[], categories: Category[], exceptions: Exception[]): LinkBuild;
export function generatedFiles(build: LinkBuild): Record<string, string>; // path under packages/library → contents
// library/src/links.ts
export function loadSectionLinks(id: string): Promise<SectionLinks>;      // {} when the section has none
export function loadRefEntries(): Promise<RefEntry[]>;
```

`buildLinks` links operating-manual sections only, and applies, in order:

- A scope runs from one heading to the next; an entry is linked once per scope.
- Blocks under heading `menu-NNN` (to the next heading) neither link nor count as a mention of `menu/NNN`.
- In a menu list table, cell `rows.<r>.0` (the number) is always linked to its row's item, and is not a mention.
- A match not wholly inside one text leaf of `parseInline` is skipped (`split by formatting`).
- Exceptions match every mention with that `text` in that section. One that matches nothing throws `exception matches nothing: <section> “<text>”`.
- `mentions` are distinct `(section, anchor)` pairs, counting mentions that were not linked because an earlier one was, in reading order.

`report` has one line per link: `<section> p<page> “<text>” -> <key>[ (note)]`, in reading order. `build-links.ts` writes the files, deletes record files that are no longer generated, and prints the count per category, the skipped list with reasons, and lines added and removed against the previous `report.txt`.

- [ ] **Step 1: Write the failing tests** (`record.test.ts`; use small made-up sections for the rules, `LIBRARY` for the rest)

```ts
it('links the first mention under each heading only', ...);        // two paragraphs naming 143, then a heading, then one: 2 spans, 1+1
it('does not link an item inside its own description', ...);       // block under menu-143 naming 143: no span, no mention
it('links each menu-list row’s number', () => {
  const t = build.sections['operating-manual/menu-items-052-177']!;
  expect(Object.values(t).flat().filter((s) => s.text === '143')).toEqual([expect.objectContaining({ to: 'menu/143' })]);
});
it('follows the name for the manual’s slip on page 133', () => {
  expect(Object.values(build.sections['operating-manual/menu-groups-5']!).flat())
    .toContainEqual(expect.objectContaining({ text: '142 TUN DIAL STP', to: 'menu/143' }));
});
it('records spans that read as their text, with targets that exist', ...); // every span: linkText(slot).slice(start,end) === text; every `to` is an entry; every home anchor is a heading id in its section
it('refuses an exception that matches nothing', () => {
  expect(() => buildLinks(LIBRARY, [menu], [{ section: 'operating-manual/transverter', text: 'no such', action: 'suppress', reason: 'x' }])).toThrow(/matches nothing/);
});
it('matches the committed files (run build-links after changing content)', () => {
  for (const [path, text] of Object.entries(generatedFiles(buildLinks(LIBRARY, [menu], EXCEPTIONS))))
    expect(readFileSync(new URL(`../../../library/${path}`, import.meta.url), 'utf8')).toBe(text);
});
```

and in `packages/library/src/links.test.ts`:

```ts
it('imports the record without import attributes', ...);          // as outline.test.ts does, over links.generated.ts
it('returns no links for a section without any', async () => { expect(await loadSectionLinks('station-monitor/installation')).toEqual({}); });
```

- [ ] **Step 2:** `pnpm test` — FAIL.
- [ ] **Step 3:** Implement, then `pnpm --filter @ftdx5000/manual-convert build-links`.
- [ ] **Step 4:** `pnpm test` — PASS.
- [ ] **Step 5:** Read the whole of `report.txt` and the skipped list. For each wrong link, add a rule or an exception with its reason; for each real mention skipped for spelling, add to `SPELLINGS` with a test. Rebuild and re-run.
- [ ] **Step 6:** `git add packages && git commit -m "Record menu item links and their catalogue"`

---

### Task 4: Draw the links

**Files:**
- Modify: `apps/web/src/library/Inline.tsx`, `Blocks.tsx`, `apps/web/src/pages/SectionPage.tsx`, `apps/web/src/styles.css`
- Create: `apps/web/src/library/useLinks.ts`, `apps/web/src/library/RefLink.tsx`, `apps/web/src/refs.test.tsx`

**Interfaces:**
- Consumes: `LinkSpan`, `SectionLinks`, `loadSectionLinks`, `loadRefEntries`.
- Produces:

```ts
Inline({ text, links }: { text: string; links?: LinkSpan[] })
BlockView({ block, base, links }: { block: Block; base: string; links?: Record<string /* slot */, LinkSpan[]> })
useSectionLinks(id: string): SectionLinks | undefined      // undefined while loading or on failure
RefLink({ span, children }: { span: LinkSpan; children: ReactNode })  // this task: <a class="ref" href="/ref/menu/143">
```

`Inline` tracks its position through the tree and splits the text leaf holding a span. A span is drawn only if `linkText(text).slice(start, end) === span.text`. `RefLink` uses the router's `Link`. Style: dotted underline in `currentColor`, solid and `--link` on hover and focus. `FrontPanel` passes no links.

- [ ] **Step 1: Write the failing tests** (`refs.test.tsx`; copy the `at` helper from `app.test.tsx`)

```tsx
it('links a menu item inside bold text without changing the words', () => {
  const { container } = inRouter(<Inline text="item “**143 TUN DIAL STP**”." links={[{ start: 6, end: 22, text: '143 TUN DIAL STP', to: 'menu/143' }]} />);
  expect(container.querySelector('strong a.ref')).toHaveAttribute('href', '/ref/menu/143');
  expect(container.textContent).toBe('item “143 TUN DIAL STP”.');
});
it('draws plain text when the record does not fit', () => { /* same text, span.text 'something else': no <a>, textContent unchanged */ });
it('shows the links on a section page', async () => { /* /library/operating-manual/menu-groups-5: await a.ref[href="/ref/menu/143"] */ });
it('still reads when the record cannot be loaded', async () => { /* vi.mock @ftdx5000/library/links so loadSectionLinks rejects: headings render, no a.ref, no unhandled rejection */ });
```

- [ ] **Step 2:** `pnpm --filter web test` — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command — PASS, including the existing every-section render test.
- [ ] **Step 5:** `git add apps/web && git commit -m "Show menu item links in section text"`

---

### Task 5: The summary

**Files:**
- Modify: `apps/web/src/library/RefLink.tsx`, `useLinks.ts`, `apps/web/src/styles.css`, `apps/web/src/refs.test.tsx`

**Interfaces:** produces `useRefEntry(key: string, wanted?: boolean): RefEntry | null | undefined` (`undefined` loading, `null` no such entry or load failure); the catalogue is fetched only once wanted.

The summary is a `span` (it sits inside paragraphs) with `role="dialog"`, labelled by its title. Contents:

- title `Menu item 143 · TUN DIAL STP`
- the site note, when the span has one
- `Description · Menu list entry`
- `Mentioned in N sections` (`1 section`; omitted when none), counting distinct sections
- a link `Everything about this item` to the gathered page

It opens on mouse hover and keyboard focus; closes on pointer leaving word and summary, focus leaving both, Escape, or a tap elsewhere. A touch tap on the word opens it and does not navigate; a mouse click or Enter navigates; modified clicks are left to the browser. At 600px and narrower it is fixed to the bottom of the screen; wider, it sits under the word and is kept inside the window.

- [ ] **Step 1: Write the failing tests**

```tsx
it('opens on focus with the item and its note, and closes on Escape', ...);   // dialog name /Menu item 143/; note text; Escape → queryByRole('dialog') null
it('opens on a touch tap without leaving the page', ...);                      // pointerDown {pointerType:'touch'} + click: dialog present, location unchanged
it('follows the link on a mouse click', ...);                                  // pointerType 'mouse': location becomes /ref/menu/143
```

- [ ] **Step 2:** `pnpm --filter web test` — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command — PASS.
- [ ] **Step 5:** `git add apps/web && git commit -m "Add the summary for a linked item"`

---

### Task 6: The gathered page

**Files:**
- Create: `apps/web/src/pages/RefPage.tsx`
- Modify: `apps/web/src/router.tsx` (`{ path: "ref/:category/:id", element: <RefPage /> }`), `apps/web/src/styles.css`, `apps/web/src/refs.test.tsx`

**Interfaces:** consumes `useRefEntry`, `useSection`, `excerpt(blocks, anchor, max)`, `BlockView`, `infoById`, `publicationById`, `citationTitle`, `pageRange`.

Order: `h1` `Menu item 143: TUN DIAL STP` (also the document title); `From the manual` (the home excerpt, up to 20 blocks, without links, then its citation linking to `section#anchor`); `In the menu list` (the facts as a definition list, cited the same way); `Mentioned in` (each mention as `section title › heading, page N`, linking to `section#anchor`; the whole section is left out when there are none). A citation reads `<publisher>, <citationTitle>, <pageRange>`.

- [ ] **Step 1: Write the failing tests**

```tsx
it('gathers the description, menu list entry and mentions, each cited', async () => {
  at('/ref/menu/143', <RefPage />, 'ref/:category/:id');
  expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Menu item 143: TUN DIAL STP');
  // text 'Setting of the Tuning Dial knob', '1Hz / 5Hz / 10Hz'; a link to /library/operating-manual/menu-groups-5#menu-143;
  // 'Yaesu Musen Co., Ltd.' at least twice; mentions include /library/operating-manual/front-panel-controls-4
});
it.each(['/ref/menu/999', '/ref/nothing/1'])('says Not found for %s', ...);
```

- [ ] **Step 2:** `pnpm --filter web test` — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command — PASS.
- [ ] **Step 5:** `git add apps/web && git commit -m "Add the page that gathers a menu item"`

---

### Task 7: Check in a browser, document, hand over for review

**Files:**
- Modify: `CLAUDE.md` (Layout: the record, `build-links` after content changes), `docs/requirements/hyperlink/requirements.md` (status), `docs/HANDOVER.md`

- [ ] **Step 1:** `pnpm check` — all tasks successful.
- [ ] **Step 2:** On the Vite dev server (`VITE_CONVEX_URL=http://127.0.0.1:1`), at 1280px and 375px, light and dark: `menu-groups-5`, `front-panel-controls-4`, `menu-items-052-177`, `/ref/menu/143`. Check hover, keyboard, tap; the summary stays on screen; `document.documentElement.scrollWidth <= innerWidth` with it open; no console errors but the favicon and dummy backend.
- [ ] **Step 3:** `cd apps/web && VITE_CONVEX_URL=http://127.0.0.1:1 pnpm build` — succeeds; the record is in separate chunks, not the main one.
- [ ] **Step 4:** Update the documents. Commit.
- [ ] **Step 5:** Give the owner a sample to read: every link carrying a site note, every `SPELLINGS` case, 15 others spread over sections, and the skipped list. **Release only on the owner's say-so** (`pnpm release minor` from a clean `main`; no index sync, content is unchanged).

---

## Later stages (a plan each, after the stage before is accepted)

2 page references · 3 controls and switches, with hand-checked CAT command pairings · 4 connectors and jacks · 5 accessories · 6 features · 7 display indications · 8 modes · 9 part references. Each adds a `Category` (and the labels its summary and page use); schematics stay parked.
