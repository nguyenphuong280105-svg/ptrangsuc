# ==========================================
# ZENORA Backend API Dockerfile (Production)
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /app
RUN npm install -g pnpm@12.18.0

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json turbo.json .npmrc ./
COPY packages/shared-types ./packages/shared-types
COPY apps/api ./apps/api
COPY prisma ./prisma

RUN pnpm install --frozen-lockfile
RUN pnpm prisma:generate
RUN pnpm --filter @zenora/shared-types build
RUN pnpm --filter @zenora/api build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4088

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-types/dist ./packages/shared-types/dist
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/prisma ./prisma

EXPOSE 4088
CMD ["node", "apps/api/dist/main.js"]
