# syntax=docker/dockerfile:1.7
# Image cho api, shop, admin (và api-migrate khi chạy PostgreSQL); dùng qua docker-compose.yml, context là gốc repo.

FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    TURBO_TELEMETRY_DISABLED=1 \
    NEXT_TELEMETRY_DISABLED=1
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/* \
 && npm install -g pnpm@9.15.9 && pnpm config set store-dir /pnpm/store
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/admin/package.json apps/admin/
COPY apps/api/package.json apps/api/
COPY apps/e2e/package.json apps/e2e/
COPY apps/shop/package.json apps/shop/
COPY packages/contract/package.json packages/contract/
COPY packages/mock-data/package.json packages/mock-data/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

FROM deps AS source
COPY . .

FROM source AS build-api
RUN pnpm turbo run build --filter=@farmery/api...
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm --filter=@farmery/api deploy --prod /out/api

FROM source AS build-shop
ARG NEXT_PUBLIC_API_URL=http://localhost:4000/api
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_OUTPUT=standalone
RUN pnpm turbo run build --filter=@farmery/shop...

FROM source AS build-admin
ARG VITE_API_URL=http://localhost:4000/api
ENV VITE_API_URL=$VITE_API_URL
RUN pnpm turbo run build --filter=@farmery/admin...

# Áp migration + seed vào PostgreSQL rồi thoát (cần prisma CLI, tsx và mã nguồn nên dùng nguyên tầng build).
FROM build-api AS api-migrate
WORKDIR /app/apps/api
CMD ["sh", "-c", "pnpm db:migrate && pnpm db:seed"]

FROM node:22-bookworm-slim AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build-api --chown=node:node /out/api ./
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]

FROM node:22-bookworm-slim AS shop
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build-shop --chown=node:node /app/apps/shop/.next/standalone ./
COPY --from=build-shop --chown=node:node /app/apps/shop/.next/static ./apps/shop/.next/static
COPY --from=build-shop --chown=node:node /app/apps/shop/public ./apps/shop/public
USER node
EXPOSE 3000
CMD ["node", "apps/shop/server.js"]

FROM nginx:1.27-alpine AS admin
COPY docker/admin-nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build-admin /app/apps/admin/dist /usr/share/nginx/html
EXPOSE 80
