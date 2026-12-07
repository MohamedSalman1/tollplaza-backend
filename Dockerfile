# Local docker compose only. Render builds this app with its native Node
# runtime (see render.yaml), not this Dockerfile.
FROM node:26-bookworm-slim
WORKDIR /app
RUN npm install -g pnpm@11
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN npm run build
EXPOSE 5000
# Same order as on Render: wait for the DB, migrate, then start
CMD ["sh", "-c", "npm run migrate:deploy && node dist/main"]
