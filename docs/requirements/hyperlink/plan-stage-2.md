# Hyperlinking, stage 2 (page references) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** “See page 122” in the operating manual takes the reader to where printed page 122 begins, and Back brings them back to where they were.

**Architecture:** A second `Category` in `manual-convert` finds page references and records each with its destination (`href`), needing no catalogue entry. Section pages gain an anchor at the start of every printed page and remember the reading position.

**Tech Stack:** As stage 1 (TypeScript, Vitest, React 19, React Router). No new dependencies.

**Spec:** [`requirements.md`](requirements.md); stage 1 plan: [`plan.md`](plan.md).

## What was checked (2026-12-07)

- 66 references in the operating manual: 63 “page N” and 3 “pages N and M”, none broken by formatting, none to another publication. They give 69 links.
- Every target page is in the library, and no printed page is shared by two sections.
- All 31 references that follow a menu item agree with the page where that item is described.
- On the live site, following a link and pressing Back returns to the **top** of the section, not to the link (seen at 1435 px → 0). This affects menu item links today.

## Two proposals for the owner (the plan assumes yes)

1. **Link every page reference**, not only the first under each heading: each is an instruction to go somewhere. This changes the design's rule for this category (3 references are repeats).
2. **Include the Back fix** (Task 1). It is not in the design, but following references is little use if the way back is lost.

## Global Constraints

- Work on branch `hyperlinks-pages`; commit per task; no push, release or deploy without the owner's say-so.
- Content files are never modified. A missing link is better than a wrong one.
- Page references have no summary and no gathered page; they look like other reference links.
- The 402 menu links do not change.
- No `dangerouslySetInnerHTML`; no `with { type: 'json' }` on dynamic imports; no Convex, search or Ask changes.
- `pnpm check` passes before the final commit.

## Review Focus

1. A reference to a page in the same section, followed twice, scrolls both times. Task 1.
2. Back returns to the reading position, even though the section's text arrives after the navigation. Task 1.
3. A page number the manual does not have, or another publication's page, gets no link. Task 3.
4. An address ending `#page-999` opens the section at the top. Task 2.
5. A new visit, as opposed to Back, still starts at the top or at the heading asked for. Task 1.

---

### Task 1: Back returns to your place

**Files:**
- Create: `apps/web/src/library/useReadingPosition.ts`, `apps/web/src/position.test.tsx`
- Modify: `apps/web/src/pages/SectionPage.tsx` (replace its second `useEffect`, the one that scrolls)

**Interfaces (produces):** `useReadingPosition(ready: boolean): void`, called by `SectionPage` with `section !== undefined`.

Behaviour: once `ready`, and again for each new `location.key`: if the navigation was `POP` and a position is held for that key, scroll to it; else scroll the element named by the hash into view; else scroll to the top. While a page is ready, each `scroll` event stores `window.scrollY` against its `location.key` (module-level `Map`). Attach and detach that listener in `useLayoutEffect`, so a shorter next page cannot overwrite the position.

- [ ] **Step 1: Write the failing tests** (jsdom: spy on `window.scrollTo` and `Element.prototype.scrollIntoView`; set `scrollY` with `Object.defineProperty`, then `fireEvent.scroll(window)`; move with `router.navigate`)

```tsx
it('returns to the reading position on Back', ...);
// open /library/operating-manual/front-panel-controls-1, wait for content, scrollY 1435 + scroll;
// navigate to /ref/menu/143, then router.navigate(-1); wait: expect(scrollTo).toHaveBeenLastCalledWith(0, 1435)
it('starts a new visit at the top, or at the heading asked for', ...);  // navigate (push) to the same section again → (0, 0); with #cat-indicator → scrollIntoView on that element
it('scrolls again when the same anchor is followed twice', ...);       // navigate('#phones-jack') twice → scrollIntoView called twice
```

- [ ] **Step 2:** `pnpm --filter web test` — FAIL (first and third).
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command — PASS.
- [ ] **Step 5:** `git add apps/web && git commit -m "Return to the reading position on Back"`

---

### Task 2: An anchor where each printed page begins

**Files:**
- Modify: `apps/web/src/pages/SectionPage.tsx`, `apps/web/src/styles.css`, `apps/web/src/position.test.tsx`

**Interfaces (produces):** in every section, before the first block of each printed page `N`: `<span id="page-N" className="page-start" />`. CSS: `display: block; scroll-margin-top: calc(var(--topbar) + 1rem)`.

- [ ] **Step 1: Write the failing tests**

```tsx
it('marks where each printed page begins', ...);
// /library/operating-manual/basic-operation: ids of .page-start equal the section's distinct block pages, each once;
// '#page-39' immediately precedes the first block of page 39
it('opens at the top when the section has no such page', ...);          // ...#page-999 → scrollTo(0, 0), content renders
```

and in `packages/library/src/content.test.ts`:

```ts
it('uses no heading id that a page anchor would take', () => {
  expect(LIBRARY.flatMap((s) => s.blocks).filter((b) => b.type === 'heading' && /^page-\d+$/.test(b.id))).toEqual([]);
});
```

- [ ] **Step 2:** `pnpm test` — FAIL (the two web tests; the library one passes already, as a guard).
- [ ] **Step 3:** Implement. For the `#page-999` case, Task 1's rule “else scroll to the top” applies when no element has the hash's id.
- [ ] **Step 4:** Same command — PASS, including every-section rendering.
- [ ] **Step 5:** `git add apps/web packages/library && git commit -m "Anchor the start of each printed page"`

---

### Task 3: Find page references and record them

**Files:**
- Create: `packages/manual-convert/src/links/pages.ts`, `pages.test.ts`, `categories.ts`
- Modify: `packages/corpus/src/links.ts`, `manual-convert/src/links/types.ts`, `record.ts`, `record.test.ts`, `build-links.ts`
- Regenerate: `packages/library/links/`, `src/links.generated.ts`

**Interfaces:**

```ts
// corpus: LinkSpan gains
href?: string;   // a direct link: it goes there, with no entry and no summary
// types.ts: Found gains
href?: string;
// pages.ts
export function pageReferences(sections: ManualSection[]): Category;   // id 'page'; entries() returns []
// categories.ts
export const categoriesFor = (sections: ManualSection[]): Category[];  // [menu, pageReferences(sections)]
```

Matching: `\b[Pp]ages? (\d+)(?: and (\d+))?`. “page 122” is one span, `to: 'page/122'`. “pages 11 and 12” is two: `pages 11` → 11 and `12` → 12. `href` is `/library/<id>#page-<N>` for the first operating-manual section, in reading order, with a block on page N. Skipped, with these reasons: no such page (`no section has this page`); text naming another work, i.e. the number followed by `of the …manual` / `in the …manual`, or preceded by `…manual, ` / `…manual on `, other than “this manual” (`another publication's page`).

In `buildLinks`, a match with `href` is subject to exceptions (suppress only: a redirect throws `exception cannot redirect <section> “<text>”`) and to the formatting check, and to nothing else: no first-per-heading rule, no own-description rule, no mention.

- [ ] **Step 1: Write the failing tests**

```ts
const P = pageReferences(LIBRARY);
const to = (s: string) => P.find(s, []).found.map((f) => [s.slice(f.start, f.end), f.to, f.href]);
it('links a page to the section that holds it', () => {
  expect(to('See page 122 for details.')).toEqual([['page 122', 'page/122', '/library/operating-manual/menu-groups-1#page-122']]);
});
it('links each of a pair', () => {
  expect(to('See pages 11 and 12 for details.').map((r) => r[0])).toEqual(['pages 11', '12']);
});
it('leaves pages it cannot be sure of', () => {
  for (const s of ['see page 999', 'see page 5 of the DMU-2000 manual', 'see the FH-2 manual, page 3']) expect(to(s)).toEqual([]);
  expect(to('described in this manual, beginning on page 116')).toHaveLength(1);
});
```

in `record.test.ts` (build with `categoriesFor(LIBRARY)`):

```ts
it('links every page reference, repeats included', () => {
  expect(allSpans.filter((s) => s.to.startsWith('page/'))).toHaveLength(69);
  expect(allSpans.filter((s) => s.to.startsWith('menu/'))).toHaveLength(402);
});
it('agrees with where the menu items beside the references are described', ...);
// for every slot with a page span preceded (within 110 characters) by a menu match: the page is a home page of one of those items
```

The committed-files test uses `categoriesFor(LIBRARY)`.

- [ ] **Step 2:** `pnpm --filter @ftdx5000/manual-convert test` — FAIL.
- [ ] **Step 3:** Implement, then `pnpm --filter @ftdx5000/manual-convert build-links`. Expected: `{"menu":402,"page":69}`, `69 added, 0 removed`.
- [ ] **Step 4:** `pnpm test` — PASS.
- [ ] **Step 5:** Read the 69 new lines of `report.txt` and any new skipped lines against the content.
- [ ] **Step 6:** `git add packages && git commit -m "Record page references"`

---

### Task 4: Draw them

**Files:**
- Modify: `apps/web/src/library/RefLink.tsx`, `apps/web/src/refs.test.tsx`

`RefLink` renders a span with `href` as `<Link className="ref" to={span.href}>` and nothing else: no wrapper behaviour, no summary, no tap interception. The stage 1 behaviour moves unchanged into an inner component for spans without `href`.

- [ ] **Step 1: Write the failing tests**

```tsx
it('goes straight to the page, with no summary, by mouse or tap', ...);
// span { to: 'page/122', href: '/library/operating-manual/menu-groups-1#page-122' }: focus → no .ref-summary;
// touch pointerDown + click → location is that path and hash
```

- [ ] **Step 2:** `pnpm --filter web test` — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command — PASS.
- [ ] **Step 5:** `git add apps/web && git commit -m "Link page references straight to the page"`

---

### Task 5: Check in a browser, document, hand over

**Files:**
- Create: `docs/requirements/hyperlink/stage-2-sample.md` (all 69, as page, words, destination, with `localhost:5198` links)
- Modify: `requirements.md` (status; page references: every one linked; Back returns to the place), `CLAUDE.md` (links now include page references), `docs/HANDOVER.md`

- [ ] **Step 1:** `pnpm check` — all tasks successful.
- [ ] **Step 2:** On the dev server (`VITE_CONVEX_URL=http://127.0.0.1:1 pnpm exec vite --port 5198`, in `apps/web`), at 1280px and 375px: `basic-operation` (“pages 11 and 12”), `front-panel-controls-1` (“page 35”), `cw-straight-key` (“page 92”). Check each lands with the target page's start below the header, Back returns within 20px, a same-section reference scrolls, and no console errors but the favicon and dummy backend.
- [ ] **Step 3:** Update the documents; commit.
- [ ] **Step 4:** One fresh review of the whole branch; fix what matters.
- [ ] **Step 5:** Hand over. **Merge and release only on the owner's say-so** (`pnpm release minor`; no index sync).
