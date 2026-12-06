# Deployment

The site is a static SPA on **Vercel** with its backend on **Convex**, set up as in sorcerers-cave. **Status: prepared, not
deployed.** Before the site goes public, settle the copyright question (the manual says "No portion of this manual may be
reproduced without the permission of YAESU MUSEN CO., LTD."; see [`../CATALOG.md`](../CATALOG.md)).

## How it works

- `vercel.json` (repo root) installs with pnpm and builds with `npx convex deploy … --cmd 'pnpm turbo build --filter=web'`.
  This deploys the Convex functions to the deployment named by the `CONVEX_DEPLOY_KEY` environment variable, then builds the
  front end with that deployment's URL as `VITE_CONVEX_URL`. The output is `apps/web/dist`.
- Git deploys are off (`git.deploymentEnabled: {"**": false}`). Production changes only through `pnpm release`. To get a dev
  site later, add a `dev` branch and enable it as sorcerers-cave does.
- SPA routes rewrite to `index.html`. Hashed `assets/` are cached for a year. The response headers set a strict CSP (scripts from the
  site itself, network access only to `*.convex.cloud`), `nosniff`, `DENY` framing and a restrictive permissions policy.
- The build copies each publication's figures (`packages/library/content/<id>/figures`, **Git LFS**) to
  `public/library/<id>/figures`. `vercel`
  from the CLI uploads your working tree, so run `git lfs pull` first. A Git-triggered build would need LFS enabled in the
  Vercel project settings.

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

After a release that changes library content, run `npx convex run ingest:syncLibrary --prod` (from `apps/web`) so the index
matches.

The backend deploys a moment before the new front end goes live. Make schema and function changes compatible with the live front
end: add first, and remove in a later release.
