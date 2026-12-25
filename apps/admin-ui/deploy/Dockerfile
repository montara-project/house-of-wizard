# syntax=docker/dockerfile:1

# The admin-ui SPA on nginx. Build from the repo root, since the app needs the
# workspace (packages/shared) and the root lockfile:
#   docker build -f apps/admin-ui/deploy/Dockerfile --build-arg VITE_API_URL=https://api.example.com .

FROM oven/bun:1.4-alpine AS build
WORKDIR /src

# Every workspace manifest must be present for a frozen install of the graph.
COPY package.json bun.lock bunfig.toml ./
COPY apps/admin-ui/package.json apps/admin-ui/
COPY apps/web-ui/package.json apps/web-ui/
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
# No git in the build context: skip husky's prepare hook.
ENV HUSKY=0
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --filter @house-of-wizard/admin-ui

COPY packages/shared packages/shared
COPY apps/admin-ui apps/admin-ui

# Vite inlines VITE_* into the public bundle: never pass secrets here.
# VITE_API_URL is the API origin the browser calls (cross-origin).
ARG VITE_API_URL
ARG VITE_APP_NAME
ENV VITE_API_URL=$VITE_API_URL VITE_APP_NAME=$VITE_APP_NAME
RUN bun run --filter @house-of-wizard/admin-ui build

# Static files only, as a non-root user on port 3001.
FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY apps/admin-ui/deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/apps/admin-ui/dist /usr/share/nginx/html

EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1:3001/ || exit 1
