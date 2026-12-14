# API and worker image. The same image runs `node dist/main.js` (API) or `node dist/worker.js` (worker).
FROM node:22-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter @agi/api... 
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @agi/shared build && pnpm --filter @agi/api build
RUN pnpm deploy --filter @agi/api --prod --legacy /out && cp -r apps/api/dist apps/api/prisma /out/ \
  && cd /out && ./node_modules/.bin/prisma generate --schema prisma/schema.prisma

FROM node:22-bookworm-slim
# Chromium renders receipts and certificates to PDF. Fonts cover French and Kinyarwanda text for R2.
RUN apt-get update && apt-get install -y --no-install-recommends chromium fonts-dejavu-core openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production CHROMIUM_PATH=/usr/bin/chromium
WORKDIR /app
COPY --from=build /out ./
RUN mkdir -p var/files && chown -R node:node var
USER node
EXPOSE 4000
CMD ["node", "--enable-source-maps", "dist/main.js"]
