# syntax=docker/dockerfile:1
# Tajma3t web app (T14): multi-stage build, Next.js standalone, non-root runtime.

FROM node:24-alpine AS base
RUN corepack enable
WORKDIR /repo

# Dependencies (better-sqlite3 may compile from source on musl).
FROM base AS deps
RUN apk add --no-cache python3 make g++
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile

# Build: Next standalone server + bundled DB bootstrap (migrate, seed if empty).
FROM deps AS build
ENV NEXT_TELEMETRY_DISABLED=1
COPY apps/web apps/web
RUN pnpm --filter @tajma3t/web build && pnpm --filter @tajma3t/web db:bundle \
 && cp -RL apps/web/node_modules/better-sqlite3 /better-sqlite3

# Runtime: only the traced server files, static assets, migrations, bootstrap.
FROM node:24-alpine AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_PATH=/data/tajma3t.db
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/db/migrations ./apps/web/db/migrations
COPY --from=build --chown=node:node /repo/apps/web/dist/bootstrap.cjs ./apps/web/db-bootstrap.cjs
# Standalone tracing drops better-sqlite3's native binary: ship the full built package
# and point the traced pnpm path at it.
COPY --from=build --chown=node:node /better-sqlite3 ./node_modules/better-sqlite3
RUN for d in node_modules/.pnpm/better-sqlite3@*/node_modules/better-sqlite3; do \
      rm -rf "$d" && ln -s /app/node_modules/better-sqlite3 "$d"; done
COPY --chmod=755 deploy/tajma3t-entrypoint.sh /usr/local/bin/tajma3t-entrypoint.sh
RUN mkdir -p /data && chown node:node /data
USER node
WORKDIR /app/apps/web
VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1:3000/ || exit 1
ENTRYPOINT ["tajma3t-entrypoint.sh"]
