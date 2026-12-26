# Public prices

**Why:** the prices of the shops are crawled, imported and matched, but only admins see them.

**Goal:** visitors see where a part is sold and what a build costs.
**Not now:** price filters, price history, scheduled crawls, prices in the MCP server.

## Approaches

- **A public endpoint of its own (chosen):** one request gives the offers of many parts. The part and
  build APIs stay as they are.
- Prices inside every part answer: fewer requests, but touches every query of the catalog.

## Rules

- Only `matched` and `approved` products with a price above 0 are shown.
- In stock first, then the cheapest. Prices are in dong.
- The total uses the cheapest offer in stock, counts a part chosen twice twice, and says how many
  parts have no price.
- A failure to load the prices never breaks the page.

## Steps

- [x] `GET /api/retail/offers?parts=<id>,<id>` gives `Record<partId, RetailOffer[]>`
- [x] Part page: the shops, price, stock and date of the price, with a link to each shop
- [x] Planner and shared build: price of each part and the total
- [x] End-to-end test, with prices in `apps/e2e/stack/seed.sql`
