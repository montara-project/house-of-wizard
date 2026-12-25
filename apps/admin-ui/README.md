# House of Wizard Admin

Back office, open to the Admin and Super Admin roles. Generated from [masb0ymas/vine](https://github.com/masb0ymas/vine) (`vite`).

## Scripts

- `bun run --filter @house-of-wizard/admin-ui dev` starts the dev server (proxies `/v1` and `/health` to the backend on :8080).
- `bun run --filter @house-of-wizard/admin-ui build` builds production output.
- `bun run --filter @house-of-wizard/admin-ui preview` serves the built SPA locally.
- `bun run --filter @house-of-wizard/admin-ui generate-routes` regenerates `src/routeTree.gen.ts`.

Environment variables are documented in `.env.example`.
