# House of Wizard

Bun workspace with a Go API and two React frontends.

| Path              | Stack                                                   | Dev port |
| ----------------- | ------------------------------------------------------- | -------- |
| `apps/api`        | Go, Fiber v3, PostgreSQL 18, Authula                    | 8080     |
| `apps/web-ui`     | vinext (Next.js App Router on Vite), Cloudflare Workers | 3000     |
| `apps/admin-ui`   | Vite SPA, TanStack Router                               | 3001     |
| `packages/shared` | Code used by both frontends                             | -        |

## Getting started

```sh
bun install
docker run -d --name house-of-wizard-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=house_of_wizard -p 5432:5432 postgres:18
```

Create `apps/api/.env` from `apps/api/.env.example` if it does not exist, and fill in
`APP_SECRET`, `FROM_ADDRESS` and `RESEND_API_KEY`; the API does not start without them.

```sh
bun run dev:api     # Go API; not part of `bun run dev`
bun run dev         # both frontends (or dev:web / dev:admin)
bun run typecheck
bun run lint        # oxlint; lint:fix repairs the import order
bun run format      # oxfmt
bun run build
bun run test        # packages/shared and web-ui
bun run test:api
```

In development both frontends proxy `/v1` and `/health` to `http://localhost:8080`.

## packages/shared

Import one file at a time; there is no barrel file:

```ts
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { useDebounce } from '@house-of-wizard/shared/hooks/use-debounce'
import { formatDate } from '@house-of-wizard/shared/lib/date'
import { ROLE_ID } from '@house-of-wizard/shared/constants/role'
```

- Components are `.tsx`; files in `hooks`, `lib`, `constants`, `dtos` and `types` are `.ts`.
- A new app needs an `@source` line for this package in its CSS, as in `apps/web-ui/app/globals.css`.
- Theme tokens live in `src/styles.css`. An app overrides them after the `@import` in its own CSS file.
- Code that needs a router, env variables or the axios instance stays in the app.
- Add shadcn/ui components from this folder: `cd packages/shared && bunx shadcn@latest add <name>`.

## Commits

Husky installs two hooks with `bun install`: `pre-commit` runs oxlint and oxfmt on the staged files, and
`commit-msg` checks the message against [Conventional Commits](https://www.conventionalcommits.org). The
next version and the changelog are derived from those messages.

## CI and release

| Workflow              | Trigger                                          | What it does                                                                  |
| --------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------- |
| `ci.yml`              | pull request, push to `main` or `dev`            | lint, formatting, typecheck, tests and builds; Go tests against PostgreSQL 18 |
| `security-audit.yml`  | the same, and every Monday                       | `govulncheck` and `bun audit --prod`                                          |
| `react-doctor.yml`    | pull request, push to `main`                     | React findings as comments; never blocks                                      |
| `release-prepare.yml` | manual                                           | runs `ci.yml`, then opens a `chore: release vX.Y.Z` pull request              |
| `release-publish.yml` | a `release/*` pull request is merged into `main` | tag and GitHub release, then starts `release.yml`                             |
| `release.yml`         | tag `vX.Y.Z`, or manual                          | pushes the images and deploys `apps/web-ui` to Cloudflare Workers             |

To release, run **Release Prepare** from the Actions tab on `main` and merge the pull request it opens.

The images are `ghcr.io/<owner>/<repo>/api` and `ghcr.io/<owner>/<repo>/admin` (nginx on port 3001), tagged
`vX.Y.Z`, `vX.Y` and `latest`; a manual run publishes `sha-<commit>`.

### Repository settings

- The [Avrea](https://docs.avrea.com/runners/) GitHub App needs access to the repository; every job runs on its runners.
- Variable `API_URL` (required): public origin of the API, such as `https://api.house-of-wizard.xyz`. It is
  built into both frontends, so a change needs a new release. `ADMIN_APP_NAME` is optional.
- Secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`: the web-ui deploy.
- Actions → General → "Allow GitHub Actions to create and approve pull requests": needed by Release Prepare.

### Deploy the API and admin to Dokploy

1. Create a separate PostgreSQL 18 service in Dokploy. Copy its internal connection URL to
   `DB_DSN` and make sure the API can reach it over the private network.
2. Create a **Docker Compose** service from this repository with path [`./docker-compose.yml`](./docker-compose.yml).
   Copy [`.env.example`](./.env.example) into **Environment** and fill in the blank values.
   Generate `APP_SECRET` once with `openssl rand -base64 32` and keep it across releases.
   Use a verified Resend sender and a valid API key. Only the API receives the environment file.
3. Set `IMAGE_TAG` to a published GHCR release for both images (Linux AMD64). For private
   packages, configure GHCR pull credentials on the deployment server. Use HTTPS origins without
   paths or trailing slashes. `API_URL` must match the value built into both frontends at release time.
4. In [Dokploy Domains](https://docs.dokploy.com/docs/core/docker-compose/domains), route the
   `API_URL` host to **api** on port **8080** and the `ADMIN_URL` host to **admin** on port **3001**.
   Enable HTTPS for both. `WEB_URL` points to the existing Cloudflare Workers site.
5. Back up an existing database before deploying. The API runs migrations on startup with seeding
   off by default. After deployment, check `$API_URL/health` and open `$ADMIN_URL`.

For optional API settings such as Google sign-in, Midtrans and storage, add the relevant variables
from [`apps/api/.env.example`](./apps/api/.env.example) to **Environment**. To upgrade, change
`IMAGE_TAG` to the new release and redeploy.

### Production domain

`domains` in `apps/web-ui/cloudflare.config.ts` is commented out, so a release does not replace the previous
site on `house-of-wizard.xyz`. Uncomment it at cutover.
