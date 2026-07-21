# syntax=docker/dockerfile:1
# ---------------------------------------------------------------------------
# Web (Next.js 15, output standalone) — imagem de produção.
# Build no contexto da RAIZ do repo:
#   docker build -f apps/web/Dockerfile --build-arg NEXT_PUBLIC_API_URL=https://api.seu-dominio -t imobia-web .
#
# ATENÇÃO: NEXT_PUBLIC_API_URL é embutido no bundle em BUILD time — construa a
# imagem com a URL da API do ambiente alvo (rebuild por ambiente).
# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH="/pnpm:$PATH"
RUN corepack enable
WORKDIR /app

FROM base AS build
ARG NEXT_PUBLIC_API_URL=http://localhost:3001
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
RUN pnpm build

FROM base AS runner
ENV NODE_ENV=production
# Saída standalone: server.js + node_modules traçados + estáticos.
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /app/apps/web/public ./apps/web/public
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
