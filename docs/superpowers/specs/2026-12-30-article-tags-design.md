# Article tags, filters and a batch of articles

## Intent

Readers find an article, and go from one to the next, by keywords which the fixed `topic` and `part`
cannot express. The site also needs more than its 9 first articles.

## Decisions

- **Tags** are free text in a new JSON column `article.tag` (migration 0015), as `topic` and `part`.
  Normalised by the shared schema: NFC, lower case, single spaces, no repeat, at most 10 of 30
  characters each.
- **`GET /article`** takes `tag` and `topic` several times, at most 10 of each. Within one of them
  any value is enough, across the filters all must hold. `q` searches the tags too.
- **`GET /article/topics`** and **`GET /article/tags?q=`** return `[{ name, count }]`, the most used
  first. Readers count published articles only, editors the drafts too.
  `tags` and `topics` become reserved slugs.
- **Related articles** count shared tags as well.
- **Frontend**: a `MultiSelect` (rules of `apps/frontend/CONVENTIONS.md`), used by the filters of
  `/article` (in the address, a change goes back to page 1) and by the editor, where new tags can be
  typed. Topics stay limited to the ones of `utils/topics.ts`. Tags show on the card and in the
  article, and link to `/article?tag=`.
- **MCP** `list_articles` filters by tag.
- **Articles**: about 20 new Vietnamese `guide` / `introduction` seeds, published, lasting knowledge
  only (no price, no model to buy). The 9 first ones get tags in the seed file. Nothing writes to the
  database: `seed-articles --apply` is run by the owner.

## Approaches

- JSON column (chosen): same pattern as `topic`, no join, enough for listing and counting.
- Tables `tag` and `article_tag`: allows renaming and merging tags, which nobody asked for.
