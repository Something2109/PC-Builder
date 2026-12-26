## PC‑Builder

Full‑stack PC parts catalog and builder with articles/guides. This project provides a Next.js frontend and a NestJS backend with MySQL and MongoDB. Everything is dockerized and fronted by Nginx.

### Features

- Parts catalog with rich specs and filters
- PC build flow with compatibility rules and validation
- Builds saved to the account and shared with a link
- Articles/guides with editor and viewer
- Authentication with JWT (cookies/headers)

## Tech Stack

- Frontend: Next.js (App Router), React, TailwindCSS
- Backend: NestJS, TypeScript, JWT
- Databases: MySQL (Sequelize), MongoDB (Mongoose)
- Infra: Docker Compose, Nginx reverse proxy

## Architecture

- Nginx fronts all traffic
  - `/` → Next.js UI
  - `/api/**` → NestJS API (global prefix is `api`)
- Next.js connects to API using `BACKEND_HOST` (already set within Docker services)
- NestJS connects to MySQL + MongoDB via environment variables

## Prerequisites

- Docker and Docker Compose v2
- A `.env` file at the repo root (or exported env vars) with secrets

### Minimal `.env` example

```
DATABASE_NAME=PC_Builder
DATABASE_USERNAME=NestjsApp
DATABASE_PASSWORD=change_me
DATABASE_ROOT_PASSWORD=change_me_root
JWT_SECRET=change_me_jwt
CSRF_SECRET=change_me_csrf
CRAWLER_INGEST_TOKEN=change_me_crawler
```

Notes:

- You can keep `DATABASE_NAME` and `DATABASE_USERNAME` as defaults or change them.
- These variables are consumed by multiple compose files under `docker/*` and by the backend.

## Quick Start

### Development (hot reload)

Runs Next.js, NestJS, Nginx, MySQL, MongoDB in dev mode with live updates.

```bash
docker compose --profile development up -d
```

Stop the stack:

```bash
docker compose --profile development down
```

### Production-like

Builds and runs optimized images.

```bash
docker compose --profile production up -d
```

Stop the stack:

```bash
docker compose --profile production down
```

## Services and Ports

- Nginx: `http://localhost:3000`
  - Proxies `/` to Next.js, `/api` to NestJS
- Next.js:
  - Dev: mapped `4000:3000` (internal 3000). Access via Nginx at 3000
  - Prod: mapped `4000:3000` (internal 3000). Access via Nginx at 3000
- NestJS:
  - Dev: mapped `5000:3000` (internal 3000). API served under `/api`
  - Prod: mapped `5000:3000` (internal 3000). API served under `/api`
- Only Nginx (and the production MCP server, which asks for its token) can be reached from other
  machines: every other port below is bound to `127.0.0.1`.
- MCP server: mapped `5002:3012`. Endpoint `/mcp`, see [apps/mcp-server](./apps/mcp-server)
- MySQL: `3306` (client) and `33060` (X Protocol)
- MongoDB: `27017`

Useful URLs (once running):

- UI: `http://localhost:3000`
- API base: `http://localhost:3000/api`

## Environment Variables

Frontend (`nextjs`):

- `BACKEND_HOST` (preconfigured in Docker: `http://nestjs-dev:3000` or `http://nestjs-prod:3000`)
- `JWT_SECRET`

Backend (`nestjs`):

- `MYSQL_HOST`, `MYSQL_PORT`
- `MONGO_HOST`
- `DATABASE_NAME`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`
- `JWT_SECRET`, `CSRF_SECRET`
- `CRAWLER_INGEST_TOKEN`: shared with the crawler, which only answers requests carrying it, and
  sends it with the crawled data
- Optional: `PORT` (defaults to 3000)

Crawler (`crawler`):

- Optional: `CRAWL_TIME`, such as `03:30`: crawl the prices of the shops every day at this time in
  Vietnam. Off when empty. A day is missed when the crawler is not running at that time
- Optional: `CRAWL_SHOPS`, such as `hacom,gearvn`: the shops to crawl then. Every one when empty

MCP server (`mcp-server`):

- `MCP_AUTH_TOKEN` (required in production): bearer token MCP clients must send
- Optional: `BACKEND_TIMEOUT_MS`

Databases (`database` stack):

- MySQL: `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`
- MongoDB: `MONGO_INITDB_DATABASE`

All of the above are wired for you in the compose files; you primarily need to supply the secrets in `.env`.

## Development Workflow

- Dev services mount the repo and hot‑reload:
  - Next.js and NestJS dev containers use `develop.watch` to sync code to `/usr/local/app`.
  - Changes in the repo reflect live in containers without rebuilds.
- API prefix is `api` (see `apps/backend/src/main.ts`). Call endpoints as `/api/...`.
- When adding image sources, update `next.config.js` `images.remotePatterns`.
- Tailwind configuration is under `tailwind.config.js`.

## Repository Layout

The project is structured as an **npm workspaces monorepo**:

- **[apps/](./apps)**: Contains application services.
  - **[frontend/](./apps/frontend)**: Next.js frontend application.
  - **[backend/](./apps/backend)**: NestJS backend API.
  - **[crawler/](./apps/crawler)**: Parts catalog crawler script.
  - **[mcp-server/](./apps/mcp-server)**: MCP server exposing PC Builder tools over Streamable HTTP or stdio.
  - **[e2e/](./apps/e2e)**: End-to-end tests of the production images, in a browser.
- **[packages/](./packages)**: Shared library modules.
  - **[shared/](./packages/shared)**: Common schemas (Zod), rules, and interfaces.
- **[docker/](./docker)**: Service-specific Docker configurations and profiles.
- **[compose.yaml](./compose.yaml)**: Root docker-compose configuration.

For a comprehensive breakdown of files, directories, and architectural components, refer to **[.agents/project_structure.md](./.agents/project_structure.md)**.
For coding standards, syntax formatting rules, and folder structure guidelines, refer to **[.agents/coding_conventions.md](./.agents/coding_conventions.md)**.

## Common Tasks

- Bring up dev stack:
  ```bash
  docker compose --profile development up -d
  ```
- View logs for a service (example NestJS dev):
  ```bash
  docker compose logs -f nestjs-dev
  ```
- Rebuild a service after dependency changes (example Next.js):

  ```bash
  docker compose build nextjs-dev && docker compose up -d nextjs-dev
  ```

- Run the end-to-end tests (Playwright). They start the production images as a separate stack on
  port 3100, with its own throwaway databases, so a running development stack is left alone:
  ```bash
  npm run e2e:up   # build, start and seed; run it again after changing the code
  npm run e2e
  npm run e2e:down # stop, and delete the data of the tests
  ```
  They need the browser of Playwright (`npx playwright install chromium`), or an installed one
  named in `E2E_CHANNEL` (`chrome` or `msedge`).

## Notes and Tips

- The API is behind Nginx; prefer `http://localhost:3000/api` in a browser/tool.
- If you want to reach the backend directly without Nginx, use `http://localhost:5000/api`.
- Ensure `.env` is present before starting the stack; compose will error if required secrets are missing.
- MySQL and MongoDB use named volumes (`Mysql`, `Mongo`) for data persistence.
