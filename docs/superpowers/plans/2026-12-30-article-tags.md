# Article tags, filters and articles Implementation Plan

> Executed by Gemini Helium in three parallel parts with no shared file; Claude reviews and runs the checks.

**Goal:** free tags on articles, filtering by tag and topic with multi selects, about 20 new seed articles.
**Spec:** docs/superpowers/specs/2026-12-30-article-tags-design.md (read it first).

## Global Constraints

- Tags: NFC, lower case, single spaces, trimmed, no repeat, at most 10 per article, 30 characters each.
- `tag` and `topic` query parameters repeat, at most 10 of each; any value within one, all filters together.
- Readers count and see published articles only; editors count drafts too.
- Follow apps/frontend/CONVENTIONS.md in the frontend. Tests find elements by role and name.
- No new dependency. No database write. No price and no model to buy in the articles.

## Interfaces (shared by the parts)

- shared/article: `MAX_TAGS = 10`, `MAX_TAG_LENGTH = 30`, `normalizeTag(text: string): string`,
  `tag: string[]` (default `[]`) on `ArticleBasicInfoSchema`; `type NameCount = { name: string; count: number }`.
- `GET /api/article?tag=a&tag=b&topic=guide&part=ram&q=x` -> `Payload<Summary>` as today.
- `GET /api/article/tags?q=text` and `GET /api/article/topics` -> `NameCount[]`, most used first, then by name.

## Review Focus

- An article saved before migration 0015 reads with `tag: []`, never null.
- A draft made in the browser (localDraft) without `tag` restores.
- Tag text with `%`, `_` or quotes in `q` or `tag` matches literally.
- A tag in the address which no article has: empty list with a way to clear the filter.
- Enter in the editor tag box adds a tag and does not submit the article.

## Task A: shared, backend, MCP

Files: packages/shared/article/index.ts; apps/backend/models/article/Article.entity.ts;
models/migrations/0015-article-tag.ts (new) and index.ts; src/article/{article.pipe,article.controller,services/article.service}.ts
and their specs; apps/mcp-server/src/tools/articles.ts and test/articles.test.ts.

- Migration adds `tag` JSON NOT NULL, existing rows `[]`; `down` removes it.
- Service: filter by `tag: string[]`, `topic: string[]`; `q` matches tags too; `tags(q, includeDrafts)`,
  `topics(includeDrafts)`; related counts shared tags.
- Controller: the two routes are declared before `:idOrSlug`; `tags` and `topics` are reserved slugs.
- MCP `list_articles`: `tag: z.array(z.string()).optional()`.
- Tests: normalisation and limits; pipe with repeated values; service conditions; routes; MCP query.

## Task B: frontend

Files: apps/frontend/src/components/ui/Input/MultiSelect.tsx (+test) and index.ts; features/article/**;
app/article/page.tsx; app/[topic]/page.tsx if needed; i18n/messages/{en,vi}/article.ts.

- `MultiSelect({ label, options: {value,label}[], value: string[], onChange, allowNew?, onOpen?, onSearch? })`.
- Editor: topic and tag use it; tags with `allowNew`, normalised with `normalizeTag`, suggestions from `/article/tags`.
- `/article`: filter by topic and tag, kept in the address, a change goes back to page 1; editors' drafts follow the filter.
- Card and article show the tags as links to `/article?tag=`. On a card which is itself a link, do not nest links.

## Task C: articles

Files: apps/backend/src/article/seed/articles.ts and seed-articles.spec.ts.

- `tag` on the 9 articles there; about 20 new Vietnamese `guide` / `introduction` articles, same structure and tone.
