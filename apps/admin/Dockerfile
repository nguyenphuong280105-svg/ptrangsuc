# ==========================================
# ZENORA Admin Dashboard Dockerfile (Production)
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /app
RUN npm install -g pnpm@12.18.0

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json turbo.json .npmrc ./
COPY packages/shared-types ./packages/shared-types
COPY apps/admin ./apps/admin

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @zenora/shared-types build
RUN pnpm --filter @zenora/admin build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3089

COPY --from=builder /app/apps/admin/.next/standalone ./
COPY --from=builder /app/apps/admin/.next/static ./apps/admin/.next/static
COPY --from=builder /app/apps/admin/public ./apps/admin/public

EXPOSE 3089
CMD ["node", "apps/admin/server.js"]
