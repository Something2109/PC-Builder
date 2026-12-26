# Brand, series and shop pages

**Status:** no product code yet. The work starts when `feat/vietnamese` is merged into
`claude/wizardly-leavitt-08bb49`, on top of that branch.

**Why:** a visitor who thinks "I want a Gigabyte board" or "what does Hacom have?" has no page to
start from. A brand is only a filter, and a shop is only a word next to a price.

**Goal:** pages which help a visitor find a part to buy, from its brand, its series or its shop.
**Not the goal:** telling the story of a brand, or advertising or ranking the shops.

## The data today (read on 2026-12-26)

- 11 brands, 12,504 parts. A brand has parts in 1 to 9 kinds. Only 6 brands have series, and launch
  dates are common only for Intel and AMD.
- 211 parts have a live price. Of each shop, live parts / also sold live by another shop / cheapest
  there: KCCShop 174/71/43, Hacom 62/55/21, GearVN 54/43/2, An Phat 43/38/13, MemoryZone 17/14/6.
- "Live" is the rule of the site: matched or approved, in stock, price above 0, read in the last
  `PRICE_DAYS` (14) days.

- 354 series: 2 without parts, 27 with one part, 95 with 2 to 4, 230 with 5 or more. AMD 159, Intel
  145, G.Skill 40, NVIDIA 4, Kingston 3, Lexar 3. Gigabyte, Asus and MSI have none. 29 series have a
  live price.

So the brand and series pages are useful at once. The shop pages are short lists, mostly CPUs and mainboards,
and grow when an admin reviews more of the waiting products.

## Approaches

- **Pages which count and link, with small endpoints of their own (chosen).** The lists of parts
  keep the filters and the sorting they have. The new pages lead to them.
- Only links to the filtered lists, no pages: almost free, but gives nothing to a shop, no page for
  a search engine, and a filter covers one kind of part at a time.
- A `shops` table and a `slug` column, with admin forms: the facts change without a release, but it
  needs a migration and an admin page for 11 names and 5 shops. A new shop needs a new crawler, so
  a release, anyway. Can come later without changing an address.

## Brand pages

`/brand`: every brand with a part, by name: its number of parts, its kinds, how many parts are in
stock.

`/brand/gigabyte`, from top to bottom:

    Gigabyte
    4,120 parts in 9 kinds. 28 in stock at the shops we follow.

    Kinds      Mainboard 2,814 · 21 in stock    Graphic card 1,076 · 5 in stock    ...
    In stock   10 parts, cheapest first: name, kind, price, shop, date of the price
    Series     (only when the brand has some) Ryzen 5000 Series 46 · Ryzen 7000 Series 42 ...
               [Show all]

- A kind opens `/part/mainboard?brand=<id>`. Its "in stock" opens the same list with
  `price_min=1&sort_key=price&sort_order=asc`.
- A series opens its own page. The ones with parts in stock first, then the largest: 12, the others
  behind "Show all". A brand without series has no such section: its kinds do that work.
- **Newest parts are left out:** they would work for 2 brands of 11.
- **Address:** `generateSlug(name)` of the shared package, else the id when it is empty. Nothing is
  stored, so no migration. Renaming a brand changes its address. If two names give the same slug,
  the lower id gets it and the other brand uses its id.
- **Unknown brand:** 404. **Brand without parts:** a page which says so, `noindex`, not in the list
  or the sitemap. **Nothing in stock:** "No shop we follow has a price for these parts now."

## Series pages

`/brand/amd/series/ryzen-5000-series`: a series always belongs to one brand, so it nests under it.

    < AMD
    Ryzen 5000 Series
    46 CPUs. (n) in stock at the shops we follow.

    [All 46] [In stock (n)]
    the table of the part lists: the specifications side by side, the price, "Compare"

- What it adds to a filtered list: a title, an address to share and to find in a search engine, and
  the parts of one series compared at a glance. "Filter these parts" opens the full list with
  `brand` and `series` set.
- One series of G.Skill has parts of two kinds: it gets a tab per kind (`?part=`). The others have
  one kind and no tabs.
- **Which ones:** every series with a part has a page, so a link never fails. Only those with 5 parts
  or more (230) are in the sitemap; a smaller one is `noindex`. A series without parts is a 404.
- **Address:** `generateSlug(name)`, as for a brand: `Legacy Intel® Core™ Processors` is
  `legacy-intel-core-processors`. Checked on the data: no empty slug, no two equal ones in a brand.
  If it happens, the same rule as for the brands applies. The name is shown as it is stored.
- **No list of all series:** 354 names of 6 brands help nobody. The brand page is their list.
- The word `series` in the address leaves `/brand/amd/family/ryzen` free for later.

## Shop pages

`/shop`: the five shops: name, number of parts found in stock, date of the last price, website.

`/shop/hacom`:

    Hacom                                                    [Visit hacom.vn]
    62 parts of our catalog are in stock here. Hacom sells more: this list has only the products
    we could match with certainty. Prices last read on 2026-12-26. Check the price at the shop.

    [All 62] [Mainboard 31] [CPU 24] [Graphic card 6] [RAM 1]
    Name        Price        Date of the price     Cheapest of 3 shops

- One row per part, with the cheapest live product of this shop. The name opens our part page, the
  price opens the product at the shop. 50 rows a page, sorted by price.
- "Cheapest of N shops" only when at least 2 shops have a live price for the part. An equal price
  counts for both. No totals and no ranking of the shops: 211 parts are too few for a fair one.
- Never shown: how many products we read or could not match. That says something about our matcher,
  not about the shop.
- **Facts of a shop:** `packages/shared/retailer/shops.ts`, a typed list of
  `{ id, name, website }`. `id` is the text already in `retail_product.retailer`: `hacom`, `gearvn`,
  `kccshop`, `anphatpc`, `memoryzone`. It is also the address. The websites come from the crawlers.
- **No street address or phone:** we have no source for them, and a wrong one harms the shop.
- **Unknown shop:** 404. A retailer which is not in the list (from an imported CSV) keeps its raw
  text beside a price and has no page. **Shop without live prices:** the page says so, `noindex`.

## Logos

None, only names. `brands.logo_url` is empty for all 11 brands, and the logos belong to the brands
and the shops. Adding them needs the user's yes.

## API

All are public `GET`s. `/api/brand` and `/api/brand/:id` stay as they are: the filters and forms use
them.

- `/api/brand/catalog`: `{ id, name, slug, kinds: { part, total, inStock }[] }[]`
- `/api/brand/catalog/:slug`: the same for one brand, with
  `series: { id, name, slug, total, inStock }[]`. Declared before `/:id`, which accepts only numbers.
- `/api/brand/catalog/:slug/series/:series`:
  `{ id, name, slug, brand: { id, name, slug }, kinds: { part, total, inStock }[] }`. The parts come
  from `GET /api/part/:part?brand=<id>&series=<id>`.
- `/api/retail/shops`: `{ id, updatedAt, kinds: { part, total }[] }[]`, `updatedAt` being the newest
  live price
- `/api/retail/shops/:shop?part=&page=&limit=`: a `TablePage` of
  `{ part: { id, name, slug, part }, price, link, updatedAt, shops, cheapest }`

The parts in stock of a brand need nothing new: `GET /api/part?brand=<id>&price_min=1&sort_key=price`
for the parts, `GET /api/retail/offers` for the shop and the date.

**One rule for "live":** it is written twice today (`RetailService.offers` and `CHEAPEST_PRICE`).
Step 1 puts one `livePriceWhere()` next to the model for the new queries. The two old places stay,
and a test checks that all agree on the edge cases.

**Speed:** measured on the local data: the counts by brand 9 ms, the parts in stock of the largest
brand 11 ms, the list of the largest shop 78 ms, as `retailer` has no index. The pages keep the
answers for 5 minutes, so **no index and no migration for now**. If the shop query passes 200 ms, add
`0008` with an index on (`retailer`, `status`, `availability`).

## Links

- **Part page:** the brand and the series open their pages. In the offers, the display name replaces the raw text and
  still opens the product; a small "All parts at Hacom" opens the shop page.
- **Home:** one row "Browse by brand" under the categories, with a link to the shops.
- **Footer:** "Brands" and "Shops" under Platform. **Header:** no change, it is already full.
- **`/part`:** a link to the brands beside the title.
- **Search:** when the words are exactly the name of a brand, a series or a shop, a link to its page on top.
- **Sitemap:** the two lists, the brands with parts, the series with 5 parts or more, the shops with live prices. Before the parts, as
  the sitemap is cut at 50,000 addresses.
- **Metadata:** title, description and canonical for each page. `/shop/hacom?part=cpu` and the next
  pages have the canonical of the shop.

## Steps

One commit each, on top of the merged Vietnamese interface. The texts of the new pages are in English
and Vietnamese from the start: new `brand.ts` and `shop.ts` in
`apps/frontend/src/i18n/messages/{en,vi}`. Every step ends with type check, lint and the tests of the
app it touches.

- [ ] **1. API of the brands and series.** `apps/backend/src/brand/{brand.controller,brand.service,brand.module}.ts`,
      new `brand.service.spec.ts`, new `apps/backend/models/sellers/live.ts`, types in new
      `packages/shared/part/brand.ts`. Tests: counts, slugs (`G.Skill` is `g-skill`, ® and ™),
      equal slugs, unknown brand, series of another brand, series without parts, old price not
      counted.
- [ ] **2. Brand pages.** New `apps/frontend/src/app/brand/page.tsx`, `app/brand/[slug]/page.tsx`,
      `features/brand/`. Tests: with and without series, nothing in stock, prices which fail to load.
- [ ] **3. Series pages.** New `app/brand/[slug]/series/[series]/page.tsx`, reusing `CompareTable`.
      Tests: one and two kinds, in stock only, `noindex` below 5 parts, unknown series.
- [ ] **4. Shops and their API.** New `packages/shared/retailer/shops.ts`,
      `apps/backend/src/retail/{retail.controller,retail.service}.ts` and its spec. Tests: one row
      per part, cheapest with 1, 2 and equal shops, old and out of stock left out, unknown shop. A
      test checks that each website gives its `id` through `normalizeDomain`.
- [ ] **5. Shop pages.** New `app/shop/page.tsx`, `app/shop/[shop]/page.tsx`, `features/shop/`.
      Tests: the tabs of the kinds, pages, empty shop, badge.
- [ ] **6. Links, sitemap, metadata.** `PartOffers.tsx`, `detail/Part.tsx`, `Footer.tsx`,
      `app/page.tsx`, `app/part/page.tsx`, `app/search/page.tsx`, `app/sitemap.ts`.
- [ ] **7. End-to-end tests.** New `apps/e2e/tests/brands-and-shops.spec.ts`, and new rows in
      `apps/e2e/stack/seed.sql` (a brand, a series, a part, offers of `hacom` and `gearvn`), so the
      existing tests keep their prices.

Steps 1-3 and 4-5 are independent: the brand and series pages can go out alone.

## Risks

- **Thin shop pages.** The text says what the list is, and empty pages are not indexed. The real cure
  is the review of the waiting products, which is not part of this work.
- **Prices get old.** After 14 days without a crawl every live list is empty. The pages then say so,
  and the counts by brand stay.
- **A wrong match shows a wrong price at a named shop.** Same risk as on the part page today. The
  link to the product and the date are always beside the price.
- **Shared pages change under us.** New files first, small edits of shared files last.

## Left out

Logos, addresses and phones of the shops, texts about a brand, reviews and ratings, ranking of the
shops, newest parts, admin forms, new crawls, the MCP server.

**Family pages:** a family is a product line for AMD (Ryzen, EPYC) but mostly a market segment for
Intel (Server, Mobile), where one series can be in several.
