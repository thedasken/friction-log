@AGENTS.md

## Git

`main` is protected (changes land through a pull request): create a branch before implementing, and commit there.

`next dev` rewrites `AGENTS.md`. Restore it (`git checkout AGENTS.md`) before staging, unless the change is the point of the commit.

## Tooling

Before changing anything in `app/`, read the matching guide in `node_modules/next/dist/docs/01-app/01-getting-started/`:

- Server Actions, forms, mutations: `07-mutating-data.md`
- Client vs Server Components, `"use client"`: `05-server-and-client-components.md`
- Data reads in pages: `06-fetching-data.md`
- Cache invalidation (`revalidatePath`): `09-revalidating.md`
- Anything else: `index.md` there, then `../02-guides/`.

Format with `pnpm format`; `prettier --write <dir>` also rewrites files outside its glob (`.css`).

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues (thedasken/friction-log) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default canonical labels: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Neon

Before Neon CLI work, Neon Auth changes, or schema/session queries, read `docs/agents/neon.md`.

### Review

Reviewers check `CODING_STANDARDS.md`.
