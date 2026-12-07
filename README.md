# ftdx5000mp

The definitive online manual for the Yaesu FTDX5000 series HF transceiver: the operating manual as a web site, with
questions answered by Claude from the manual (and, later, community sources), every answer cited and linked to its source.

A pnpm + Turborepo monorepo:

- `packages/corpus` — source-agnostic types for documents, chunks and attribution.
- `packages/manual` — the converted operating manual.
- `packages/manual-convert` — the PDF conversion pipeline.
- `apps/web` — *(planned)* React + Vite site with a Convex backend.

Sources and their attributions: [`docs/CATALOG.md`](docs/CATALOG.md).

See [`docs/requirements/convert-manual/`](docs/requirements/convert-manual/plan.md) for the plan.

## Run it locally

You need Node 22 or later, pnpm, and [Git LFS](https://git-lfs.com) (the PDFs and figures are stored with it).

```bash
git lfs pull
pnpm install
```

**Pages only** (library, front panel, parts, links; search and Ask will not work), with no accounts needed:

```bash
VITE_CONVEX_URL=http://127.0.0.1:1 pnpm --filter web dev
```

Then open http://localhost:5173.

**With search and Ask**, you need access to a Convex deployment. In one terminal:

```bash
pnpm --filter web convex     # sign in the first time; writes apps/web/.env.local and keeps the backend in step
```

and in another:

```bash
pnpm --filter web dev
```

A new deployment also needs its keys and content, once, from `apps/web`:

```bash
npx convex env set ANTHROPIC_API_KEY -- '<key>'    # Ask
npx convex env set VOYAGE_API_KEY -- '<key>'       # embeddings
npx convex run ingest:syncLibrary                  # load the library into the search index
```

Deploying to the live site is described in [`docs/deployment/README.md`](docs/deployment/README.md).

## Develop

```bash
pnpm test
pnpm typecheck
pnpm check          # typecheck, tests and every converted section against its PDF; run before committing
```

The operating manual is © Yaesu Musen Co., Ltd.; community content is credited to its authors and linked to where it was posted.
