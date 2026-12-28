# $0 self-host image (Class F: runs on owner's existing hardware). No paid base services.
FROM node:22-alpine AS webbuild
WORKDIR /src/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
COPY scripts/prerender.mjs /src/scripts/prerender.mjs
COPY server/ /src/server/
COPY migrations/ /src/migrations/
RUN npm run build && node /src/scripts/prerender.mjs

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8787 DATA_DIR=/app/data
COPY server/ ./server/
COPY migrations/ ./migrations/
COPY --from=webbuild /src/web/dist ./web/dist/
RUN mkdir -p /app/data/uploads-private /app/data/uploads-public
VOLUME ["/app/data"]
EXPOSE 8787
HEALTHCHECK --interval=60s --timeout=5s CMD wget -qO- http://127.0.0.1:8787/api/v1/health || exit 1
CMD ["node", "server/index.js"]
