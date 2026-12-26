## Frontend Overview (Next.js)

### Purpose

- Provides the user interface for browsing parts, building PCs, searching, reading articles/guides, and authentication.

### Tech Stack

- Next.js ^15 (App Router), React ^19
- Styling: TailwindCSS ^4
- Data fetching: Axios
- Validation/types: Zod

### Key Configuration

- [apps/frontend/next.config.js](./apps/frontend/next.config.js):
  - `env.PageSize = "50"`
  - `images.remotePatterns` for external product/content image hosts
- [apps/frontend/tailwind.config.js](./apps/frontend/tailwind.config.js):
  - Content includes `app/**/*`, `src/**/*`
  - Extended theme colors; `darkMode: "selector"`

### Routing Structure (App Router)

- Root: [apps/frontend/src/app/](./apps/frontend/src/app/)
  - `/` → `app/page.tsx`
  - `/build` → `app/build/page.tsx`, with nested `[product]/`, `saved/` (the builds of the account) and `shared/[shareId]/` (a build seen from its link)
  - `/compare/[part]?parts=slug,slug` → `app/compare/[part]/page.tsx`, 2 to 4 parts of one kind side by side
  - `/brand`, `/brand/[slug]`, `/brand/[slug]/series/[series]` → the brands, with their kinds of parts, series and prices in stock
  - `/shop`, `/shop/[shop]` → the shops of `packages/shared/retailer/shops.ts`, with what they have in stock
  - `/part` → list, with dynamic segments `app/part/[part]/[id]/` and `new/`
  - `/article` → article list and `[id]/` with `edit/`
  - `/[topic]/[part]` → topic/part content and `edit/`
  - `/auth/login`, `/auth/signup` and `/auth/refresh`
  - `/account` → the account of the signed in user: change the password
  - `/search`, error and not-found boundaries

### Features & Components Overview

- Shared UI & Layout: [apps/frontend/src/components/](./apps/frontend/src/components/)
  - `components/layout/`: layout wrappers and UI headers
  - `components/ui/`: baseline primitives (modals, fields, grid)
- Domain Modules: [apps/frontend/src/features/](./apps/frontend/src/features/)
  - `features/part/`: rich detail cards, filters, forms, inputs, summaries, tables
  - `features/build/`: builder forms, list, results, and build validation context
  - `features/brand/`, `features/shop/`: what the pages of the brands and the shops read, without a cache as they show prices (`utils/load.ts`)
  - `features/compare/`: the parts chosen to compare (kept in the browser), their bar, and the comparison table
  - `features/article/`: display blocks (Image/List/Paragraph/Section) and Notion-style editor
  - `features/auth/`: `LoginForm`, `UserPanel`
- Custom Hooks: [apps/frontend/src/hooks/](./apps/frontend/src/hooks/)
- Shared utilities: [apps/frontend/src/utils/](./apps/frontend/src/utils/) (e.g. customized Axios instance with CSRF)

### Data Flow

- API base is provided via `BACKEND_HOST` (in Docker env). Nginx proxies `/api` to NestJS, so the UI can call relative `/api/*` in containerized environments.
- Auth flows use JWT (via cookies/headers) and server/client components as needed.

### Languages

- The interface is in English and Vietnamese: [apps/frontend/src/i18n/](./apps/frontend/src/i18n/). The addresses are the same in both.
- The language comes from the `locale` cookie, set by the switch in the header, else from the `Accept-Language` header (`i18n/locale.ts`).
- The texts are in `i18n/messages/<language>/<feature>.ts`. English is the source: a key missing in Vietnamese is a type error. The words to use in Vietnamese are listed in `i18n/messages/vi/index.ts`.
- Read them with `await getT("home")` (`i18n/server`) in a server component, and `useT("ui")` (`i18n/client`) in a client one. `t("page", { page })` fills `{page}`; `t.rich` accepts elements; a text `{ one, other }` follows its `count`.
- Only the texts of the current language are sent to the browser, without the features read on the server alone (`ServerName` in `i18n/messages/index.ts`).
- What `packages/shared` or the backend gives in English is translated in the frontend, by its English text or its code, and stays in English when it is not listed: the names of the products and specifications (`<Label of="PSU" />`, `useLabels`, `getLabels`, in `messages/vi/labels.ts`), the errors and the messages of the zod schemas (`useAnswers`, in `messages/vi/answers.ts`), and the compatibility issues (`useIssueText`, in `messages/vi/issue.ts`). A new name or issue code without a translation fails a test or the type check.
- `lang-vi:` is a Tailwind variant for a style of the Vietnamese pages only.
- The admin pages, and what comes from the database, are not translated.

### Images

- External domains whitelisted in `next.config.js` to allow product images (retailer CDNs, etc.).

### Development

- Services in [docker/nextjs/compose.yaml](./docker/nextjs/compose.yaml) provide `nextjs-dev` and `nextjs-prod` services.
- Dev service uses `develop.watch` to sync local repo into the container for HMR.
- Nginx proxies:
  - Dev: `/` → `http://nextjs-dev:3000`
  - Prod: `/` → `http://nextjs-prod:3000`

### Key Paths

- App routes: `apps/frontend/src/app/*`
- UI features: `apps/frontend/src/features/*`
- UI layout/shared: `apps/frontend/src/components/*`
- Hooks & utilities: `apps/frontend/src/hooks/*`, `apps/frontend/src/utils/*`
