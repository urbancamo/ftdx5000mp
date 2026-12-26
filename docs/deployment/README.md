# Deployment

The site is a static SPA on **Vercel** with its backend on **Convex**, set up as in sorcerers-cave. **Status: live** at
https://ftdx5000mp.vercel.app (`v0.18.0`, 2026-12-26, added the DMU-2000 Technical Supplement, with its PDF and parts lists; `v0.17.0`, 2026-12-13, added Vercel Web Analytics; `v0.16.0` that day added the daily groups.io sync and a favicon; `v0.15.1` that day reordered the publications; `v0.15.0` that day added the VL-1000 operating manual, VP-1000 power supply sheet and VL-1000 Technical Supplement, with their PDFs and parts lists; `v0.14.1` that day put three microKEYER II headings on their own lines; `v0.14.0` that day added microHAM's micro KEYER III and microKEYER II manuals; `v0.13.1` that day marked the publications reviewed; `v0.13.0`, 2026-12-12, added the SCU-17 and DMU-2000 manuals; `v0.12.1`, 2026-12-08; `v0.12.0` that day added the groups.io community threads; before it, the operating manual, CAT reference, station monitor manual and
Technical Supplement, with the parts lists, the Technical Supplement's PDF, and links in the operating and station monitor manuals and the Technical Supplement, headings included, from menu
items, page references, controls, connectors, indications, accessories, features and modes; zooming of parts drawings and service manual figures; a front-panel explorer with a highlight for every control;
the service manual's exploded views, diagrams and parts layouts).

**Copyright.** The operating manual says "No portion of this manual may be reproduced without the permission of YAESU
MUSEN CO., LTD."; the Technical Supplement is © Vertex Standard and its PDF is marked as not to be copied. Publishing
the supplement and offering its PDF was the owner's decision (2026-12-07); see [`../CATALOG.md`](../CATALOG.md). To
withdraw it, remove the publication, `Publication.pdf`, the asset and its lines in `.vercelignore` and
`apps/web/scripts/sync-figures.mjs`, then release and sync. The repository is public and keeps the files in its history
until that is rewritten.

**VL-1000.** The amplifier and power supply manuals and their service manual are Yaesu and Vertex Standard publications
marked as not to be reproduced; publishing them and offering all three PDFs was the owner's decision (2026-12-13).
Withdraw them the same way.

**microHAM.** The micro KEYER III and microKEYER II manuals are © microHAM, whose permission is **pending**; publishing
them meanwhile was the owner's decision (2026-12-13). To withdraw them, remove both from the two publication registries
(with their section lists, content, links, `LINKED` entries and exceptions) and the PDFs from `docs/assets/`, then
release and sync. The history keeps them until it is rewritten.

## How it works

- `vercel.json` (repo root) installs with pnpm and builds with `npx convex deploy … --cmd 'pnpm turbo build --filter=web'`.
  This deploys the Convex functions to the deployment named by the `CONVEX_DEPLOY_KEY` environment variable, then builds the
  front end with that deployment's URL as `VITE_CONVEX_URL`. The output is `apps/web/dist`.
- Git deploys are off (`git.deploymentEnabled: {"**": false}`). Production changes only through `pnpm release`. To get a dev
  site later, add a `dev` branch and enable it as sorcerers-cave does.
- SPA routes rewrite to `index.html`. Hashed `assets/` are cached for a year. The response headers set a strict CSP (scripts from the
  site itself, network access only to `*.convex.cloud`), `nosniff`, `DENY` framing and a restrictive permissions policy.
- The build copies each publication's figures and parts-layout drawings
  (`packages/library/content/<id>/{figures,layouts}`) and the one downloadable PDF (`docs/assets/`) to
  `public/library/<id>/` (`apps/web/scripts/sync-figures.mjs`). All are **Git LFS** files and `vercel` from the CLI uploads
  your working tree, so run `git lfs pull` first (the build stops if the PDF is only an LFS pointer). A Git-triggered build
  would need LFS enabled in the Vercel project settings.
- `.vercelignore` keeps `docs/` out of the upload except that PDF. A new download needs a line there and in
  `sync-figures.mjs`.
- Vercel Web Analytics counts page views (`apps/web/src/main.tsx`). `analytics.ts` removes the query string first, so search
  terms and Ask questions are not sent. It records nothing until Analytics is enabled in the Vercel project; its script and
  requests are on the site's own domain (`/_vercel/insights/`), which the CSP allows.
- Run `vercel` only through `pnpm release`: a bare `vercel` uploads whatever is in the folder, including uncommitted work.

## Deployments

| | Convex | Notes |
|---|---|---|
| Dev | `pleasant-crab-673` (`npx convex dev`, `.env.local`) | used by local development |
| Production | `careful-fish-904` (eu-west-1) | the live site, https://ftdx5000mp.vercel.app |

## First deploy (checklist)

1. `vercel link` from the repo root (new project, root directory = repo root).
2. In the Convex dashboard, generate a **production** deploy key, then `vercel env add CONVEX_DEPLOY_KEY production`.
3. Production settings: `cd apps/web && npx convex env set ANTHROPIC_API_KEY --prod -- '<key>'` (a key of its own, in a
   workspace with a Console spend limit), and `npx convex env set VOYAGE_API_KEY --prod -- '<key>'` for embeddings.
4. `pnpm release 0.1.0` (see below), then load the corpus into the production index:
   `cd apps/web && npx convex run ingest:syncLibrary --prod` (this also builds the vector index).
5. Check: a section page, search (`ground`), and one Ask question with its cited sources.

## Releasing

```bash
pnpm release minor            # or patch, or an exact version; --dry-run to preview
```

`scripts/release.mjs` refuses to run unless you are on a clean `main` that matches GitHub. It sets the version in
`apps/web/package.json`, then commits and tags it locally and runs `vercel --prod`. If the deploy fails, it removes the commit
and tag. If the deploy succeeds, it pushes `main` and the tag together and creates a GitHub Release. You need the Vercel CLI and `gh`.

After a release that changes library content, load it into the production index so search and Ask match the pages.
From `apps/web`:

```bash
npx convex run ingest:syncLibrary --prod
npx convex run embeddings:embedMissing --prod   # 0 embedded = the vector index is complete
```

`--prod` needs a checkout with a configured deployment (`.env.local`, written by `pnpm --filter web convex`). Without
one, drop `--prod` and put the production deploy key in the environment instead, here read from the ignored root `.env`
so it is never printed:

```bash
CONVEX_DEPLOY_KEY="$(sed -n 's/^ftdx5000mp-convex-deploy=//p' ../../.env | tr -d '"\r')" npx convex run ingest:syncLibrary
```

New and changed groups.io threads are read daily by the Convex cron (`docs/requirements/groupsio/plan.md`). It needs
`GROUPSIO_API_KEY` on the deployment: `npx convex env set GROUPSIO_API_KEY --prod -- '<key>'`. Remove that variable to
stop it. `npx convex run groupsio:sync --prod` runs it at once.

The backfill's community threads are loaded separately, with the deploy key in the environment as above, from
`packages/source-groupsio`: `node src/upload.ts --send` (`--prod` is not passed on, so without the key this loads dev).
Remove a thread or an author with `npx convex run community:withdraw … --prod`.

`syncLibrary` reports what it inserted, updated, left unchanged and removed (v0.4.0: 37 inserted, 71 unchanged). Then
check the live site: a new section, search, a part (`Q1010`) and one Ask question with its cited sources.

The backend deploys a moment before the new front end goes live. Make schema and function changes compatible with the live front
end: add first, and remove in a later release.
