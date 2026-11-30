# ==========================================
# ZENORA Storefront Next.js Dockerfile (Production)
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /app
RUN npm install -g pnpm@12.18.0

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json turbo.json .npmrc ./
COPY packages/shared-types ./packages/shared-types
COPY apps/storefront ./apps/storefront

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @zenora/shared-types build
RUN pnpm --filter @zenora/storefront build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3088

COPY --from=builder /app/apps/storefront/.next/standalone ./
COPY --from=builder /app/apps/storefront/.next/static ./apps/storefront/.next/static
COPY --from=builder /app/apps/storefront/public ./apps/storefront/public

EXPOSE 3088
CMD ["node", "apps/storefront/server.js"]
