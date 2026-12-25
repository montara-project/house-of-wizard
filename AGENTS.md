# Repository Rules

## Workflow

- **Feature & wiring work**: Enter `/plan` mode before building or wiring a feature. Clarify expected behavior, scope, and edge cases with the user and get plan approval before editing code.
- **`gofi:*` and `vine:*` skills**: `apps/api` came from gofi, the frontends from vine. When following those skills here, substitute:
  - `pnpm` → `bun` (one `bun.lock` at the root).
  - API base path `/api/v1` → `/v1`, and `/api/health` → `/health`.
  - `@/components/ui`, `@/components/block/common`, `@/components/block/form`, `@/hooks` and the generic parts of `@/lib` and `@/types` → `packages/shared`.

## Code Style (all apps and packages)

### No nested conditionals

Do not nest `if`/`else` blocks or chain ternaries (`a ? b : c ? d : e`), in Go or TypeScript, including JSX. Nested branches are hard to read, so make each decision readable on its own:

- **Return early.** Handle edge cases and errors first with guard clauses, then write the main path unindented.
- **Name the decision.** Put a condition or its result in a well-named variable (`const isExpired = …`, `label := …`) instead of repeating or nesting the expression.
- **Extract a function.** Move a multi-way decision into a small function that returns early per case, such as `statusLabel(order)` or `roleHome(role)`, and call it from the branch site.
- **Use a lookup or `switch`.** Map a value to its result with an object or map, or with a flat `switch`, rather than with an `else if` ladder.

A single `if`/`else` or a single ternary is fine.

## SQL (`apps/api`)

- **Writing SQL** (migrations, schema, indexes, queries in Go): load the `postgres-best-practices` skill (`.agents/skills/postgres-best-practices/SKILL.md`) first and follow it. The database is PostgreSQL 18.
- **Finishing a task or feature that touched SQL**: review every changed migration and SQL statement against `postgres-best-practices` before reporting it done. Fix what the review flags, or state why a finding stays.

## Frontend (`apps/web-ui` & `apps/admin-ui`)

Paths below are relative to the source root, which `@/` maps to: `apps/web-ui/` itself (no `src/`) and `apps/admin-ui/src/`.

### Forms

- Build all forms with `useAppForm` from `@house-of-wizard/shared/hooks/form` (TanStack Form).

### API Layer Flow

Follow the layered flow `lib/api/services` → `lib/api/queries` → `components`:

- `lib/api/dtos/` — Zod schemas and types for request and form payloads, per resource.
- `lib/api/models/` — API response object types.
- `lib/api/services/` — HTTP endpoint calls typed with DTOs and models.
- `lib/api/queries/` — TanStack Query keys, query options, and mutations wrapping `services/`.
- `components/` — Consume `queries/`; keep direct HTTP calls in `services/`.

### Shared Code (`packages/shared`)

- **Code used in more than one place** (two features, or two workspaces): move it into `packages/shared` so every workspace imports one copy. Under `packages/shared/src/`, generic primitives go in `components/ui/`, composed sections in `components/block/`, and the rest in `hooks/`, `lib/` (functions), `constants/` (variables), `dtos/` or `types/`.
- Keep shared code app-agnostic: take data, labels and handlers as props, and leave app API calls (`lib/api/`), env and routes in the app.
- Import one file per path (`@house-of-wizard/shared/components/ui/button`); there is no barrel. The `exports` map resolves `components/*` to `.tsx` and every other folder to `.ts`, so a file with the other extension cannot be imported.
- Start a shared component that uses hooks, event handlers or browser APIs with `'use client'`: `apps/web-ui` renders Server Components.
- Add shadcn/ui components from `packages/shared`, the only folder with a `components.json`.

### Routes & Component Boundaries

- Reserve route files (`app/**/page.tsx` in web-ui, `routes/**` in admin-ui) strictly for page rendering, top-level page content composition, session guards, and SEO metadata.
- Move hooks, state logic, and helpers to `hooks/` or `lib/`.
- Place partial and section components in `components/` grouped under their matching page/feature directory (e.g., `components/block/<feature>/`).
