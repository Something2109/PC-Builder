## Backend Overview (NestJS)

### Purpose

- Provides REST API for parts catalog, PC builds, articles, authentication, and users.
- Serves under the global prefix `/api` (set in [apps/backend/src/main.ts](./apps/backend/src/main.ts)).

### Tech Stack

- NestJS ^12, TypeScript ^6. NestJS is only made of ES modules now: the tests need Node 24.9 or newer, and `npm test` instead of `npx jest`, which misses `--experimental-vm-modules`
- Auth: JWT (`@nestjs/jwt`), cookie parsing
- ORM: Sequelize (`sequelize-typescript`) for MySQL
- Config: `@nestjs/config`

### Entry and Core Setup

- [apps/backend/src/main.ts](./apps/backend/src/main.ts) initializes the app, sets `api` prefix, calls `setupApp` ([app.setup.ts](../../apps/backend/src/app.setup.ts): cookies, forged requests, body limits), listens on `PORT` (default 3000).
- [apps/backend/src/app.module.ts](./apps/backend/src/app.module.ts) wires:
  - `JwtModule` (global) with `JWT_SECRET`, `expiresIn: 30m`.
  - `SequelizeModule.forRoot(...)` using `MYSQL_HOST/PORT`, `DATABASE_*` and `ConnectionOptions`.
  - Global `AuthGuard` via `APP_GUARD`.
  - `SessionExtractionMiddleware` applied to all routes.

### Modules

- `apps/backend/src/article/`: CRUD for articles; service for articles; the entity is in `models/article/`. `npm run seed-articles --workspace=apps/backend -- --apply` adds the first articles (`seed/articles.ts`) and leaves the ones already saved.
- `apps/backend/src/auth/`: Login/refresh/guarding; `auth.guard.ts`, `auth.service.ts`. `session.service.ts` keeps one row per signed in device (`user_session`). `account.controller.ts` changes the password (`POST /api/account/password`) and closes the other sessions.
- `apps/backend/src/alias/`: Aliases of the crawled keys. `alias.service.ts` changes them, `DbAliasRegistry` holds them in memory for the mapper.
- `apps/backend/src/cdn/`: The only upload route (`POST /api/media/upload`); pictures are encoded again as WebP.
- `apps/backend/src/build/`: Build workflows and validations, exposes endpoints to compute/validate builds. Validation issue codes: [build_issues.md](./build_issues.md).
- `apps/backend/src/saved-build/`: The builds kept in the accounts (`saved_build`, part ids only) and their public links (`GET /api/saved-build/shared/:shareId`). The build of another user answers 404.
- `apps/backend/src/brand/`: The brands. `/api/brand/catalog` gives the visitors the brands and series with their counts; their addresses come from their names (`withSlugs`), nothing is stored.
- `apps/backend/src/retail/`: The products of the shops. A price counts when `isLive()` (`models/sellers/live.ts`) says so.
- `apps/backend/src/part/`: Parts listing/filtering/detail; includes interfaces and Sequelize services.
- `apps/backend/src/user/`: User management, guards, pipes, and service.

### Data Stores

- MySQL: Primary relational store for structured entities (via Sequelize). Auto-loads models.
  - The schema is managed by migrations ([apps/backend/models/migrations](../../apps/backend/models/migrations)), never synced from the models (`synchronize: false`).
  - Pending migrations run when the app starts (`MigrationService`); skip with `DB_MIGRATE=false` and run `npm run migrate --workspace=apps/backend` (`-- status`, `-- down`) instead.
  - To change the schema: change the entity, add `models/migrations/NNNN-description.ts` (`up`/`down` with the `QueryInterface`), list it in `models/migrations/index.ts`. Never edit a released migration.
  - [mysql.spec.ts](../../apps/backend/models/migrations/mysql.spec.ts) runs the migrations on a real server. A test which needs one uses `models/testing.ts`: it runs when `TEST_MYSQL_URL` is set (as in CI), in a database it creates and drops.
  - `crawl_process_log` keeps the logs of the crawls for 14 days; `CrawlerService` deletes the older ones at the start and every day.
  - A part information attribute is declared in the shared zod schema, the entity and the product mapping; [schema-consistency.spec.ts](../../apps/backend/models/schema-consistency.spec.ts) checks they match.

### Security & Middleware

- JWT-based auth (global availability) with cookie-based session extraction.
- Refresh tokens change on every refresh. The replaced one is accepted for 30 seconds, for the requests sent together; used later, it closes the session. Store only their SHA-256: bcrypt reads 72 bytes, the same in every token of a user.
- CSRF: `app.enableCsrfProtection()` of NestJS refuses a write which the browser says comes from another site (`Sec-Fetch-Site`, else `Origin` against `Host`), except from `FRONTEND_URL`. There is no token. A proxy must keep the `Host`. A `GET` is never checked, so it must not change anything a user cares about.
- Validate with a schema on the parameter: `@Body({ schema: Schema })`, also for `@Query` and `@Param`. The global `validationPipe` (`utils/validation.pipe.ts`) checks it. A test which builds a module needs it as `APP_PIPE`.
- Read a cookie with `@Cookies(name)`. `cookie-parser` is only there for the session, read in a middleware.
- JSON bodies are limited to 100 KB, except the batch routes listed in `main.ts` (10 MB).
- `AuthGuard` as a global guard for role-based access.
- `SessionExtractionMiddleware` attaches session/user context from cookies/headers.

### Environment Variables

- `MYSQL_HOST`, `MYSQL_PORT`
- `MYSQL_SSL_CA`: CA certificate path; the MySQL connection then uses TLS and verifies the server certificate. In Docker, the `mysql-certs` service creates the certificates (volumes `MysqlTls`, `MysqlCa`) and MySQL requires TLS on TCP.
- `DATABASE_NAME`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`
- `JWT_SECRET`
- `PORT` (optional; default 3000)
- The ones read with `ConfigService` are declared in `src/config/env.ts`: the app does not start when one is wrong. Read them with `config.get("NAME", { infer: true })`.

### Docker & Networking

- Services in [docker/nestjs/compose.yaml](./docker/nestjs/compose.yaml):
  - `nestjs-dev` (port 5000→3000), `nestjs-prod` (port 5000→3000)
  - Reads env (see above), profile-based startup
- Proxied by Nginx:
  - Dev: `/api` → `http://nestjs-dev:3000`
  - Prod: `/api` → `http://nestjs-prod:3000`

### Development

- Start stack with profiles via root [compose.yaml](./compose.yaml) includes.
- Dev service uses `develop.watch` to sync code into the container for hot-reload.

### Key Paths

- App entry: [apps/backend/src/main.ts](./apps/backend/src/main.ts)
- App module: [apps/backend/src/app.module.ts](./apps/backend/src/app.module.ts)
- Feature modules: `apps/backend/src/*`
- Models/options: `apps/backend/models/*`
