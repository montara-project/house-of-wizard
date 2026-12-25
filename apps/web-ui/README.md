# House of Wizard Web

Public site: courses, private cohort, checkout and profile. Generated from [masb0ymas/vine](https://github.com/masb0ymas/vine) (`vinext-cf`).

## Scripts

- `bun run --filter @house-of-wizard/web-ui dev` starts the dev server (proxies `/v1` and `/health` to the backend on :8080).
- `bun run --filter @house-of-wizard/web-ui build` builds production output.
- `bun run --filter @house-of-wizard/web-ui start` previews the built Worker locally.
- `bun run --filter @house-of-wizard/web-ui deploy` deploys to Cloudflare Workers (`cf auth login` or `CLOUDFLARE_API_TOKEN`).

Environment variables are documented in `.env.example`.

## Sessions

- Tokens live in cookies of this site (`packages/shared/src/lib/token-storage.ts`). Pages check on the server
  that they exist (`lib/auth/handler.ts`); the API is what verifies them.
- Google sign-in returns to `/auth/callback`, which trades the API's session cookie for tokens. The cookie is
  `SameSite=Lax`, so the API must be on the same site as this app (such as `api.house-of-wizard.xyz`), with
  this origin in the API's `CORS_ALLOWED_ORIGINS`.

## Checkout

Select Plan opens a transaction and moves to the Midtrans page. Midtrans returns the buyer to
`/payment/finish?order_id=…` (the API's `WEB_URL`), which polls the API for the status and ignores the status in the URL.
