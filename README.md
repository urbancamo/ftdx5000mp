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

## Develop

```bash
pnpm install
pnpm test
pnpm typecheck
```

The operating manual is © Yaesu Musen Co., Ltd.; community content is credited to its authors and linked to where it was posted.
