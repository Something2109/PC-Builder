import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import { connectClient, contextFor, MockBackend, startMockBackend, textOf } from "./helpers";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [CPU, RAM, PSU, CASE] = [1, 2, 3, 4].map(id);

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

const offer = (price: number, availability = true, days = 2) => ({
  name: `Shop name ${price}`,
  price,
  link: `https://shop.example/${price}`,
  availability,
  retailer: "shop.example",
  updatedAt: daysAgo(days),
});

const priced = (price: number, in_stock = true, days = 2) => {
  const { name, link, retailer } = offer(price);
  return { retailer, product_name: name, price, in_stock, price_age_days: days, link };
};

/** The dates move with the clock: compare the age only. */
const withoutDates = (value: unknown) =>
  JSON.parse(JSON.stringify(value, (key, item) => (key === "price_date" ? undefined : item)));

describe("price tools", () => {
  let backend: MockBackend;
  let session: Awaited<ReturnType<typeof connectClient>>;

  const OFFERS = {
    [CPU]: [offer(5_000_000), offer(5_500_000), offer(4_000_000, false, 20)],
    [RAM]: [offer(1_500_000)],
    [PSU]: [offer(900_000, false, 40), offer(1_000_000, false, 15)],
  };

  before(async () => {
    backend = await startMockBackend();
    session = await connectClient(contextFor(backend.url));
  });

  after(async () => {
    await session.close();
    await backend.close();
  });

  beforeEach(() => {
    backend.requests.length = 0;
    backend.respond((req, res) => {
      if (req.path === "/api/retail/offers") return void res.json(OFFERS);
      // As the backend does: the parts it does not know are left out.
      const known = new Set([CPU, RAM, PSU, CASE]);
      const summary = (partId: string) => ({ id: partId, name: `Part ${partId.slice(-1)}` });
      res.json(
        Object.fromEntries(
          Object.entries(req.body as Record<string, string | string[]>)
            .map(([product, value]) => [
              product,
              Array.isArray(value)
                ? value.filter((part) => known.has(part)).map(summary)
                : known.has(value)
                  ? summary(value)
                  : undefined,
            ])
            .filter(([, value]) => value)
        )
      );
    });
  });

  it("get_part_prices lists the shops and names the parts without a price", async () => {
    const result = await session.call("get_part_prices", { ids: [CPU, PSU, CASE, CPU] });

    assert.deepEqual(
      backend.requests.map(({ method, path, query }) => ({ method, path, query })),
      [{ method: "GET", path: "/api/retail/offers", query: { parts: `${CPU},${PSU},${CASE}` } }]
    );
    assert.deepEqual(withoutDates(result.structuredContent), {
      currency: "VND",
      parts: [
        { id: CPU, offers: [priced(5_000_000), priced(5_500_000), priced(4_000_000, false, 20)] },
        { id: PSU, offers: [priced(900_000, false, 40), priced(1_000_000, false, 15)] },
      ],
      out_of_stock: [PSU],
      no_price: [CASE],
    });
    assert.match(textOf(result), /"price_date":"\d{4}-\d{2}-\d{2}T/);
  });

  it("get_part_prices refuses slugs and more than 20 parts", async () => {
    const slug = await session.call("get_part_prices", { ids: ["ryzen-7"] });
    assert.equal(slug.isError, true);
    assert.match(textOf(slug), /not its slug or name/);

    const ids = Array.from({ length: 21 }, (_, index) => id(index));
    assert.equal((await session.call("get_part_prices", { ids })).isError, true);
    assert.equal(backend.requests.length, 0);
  });

  it("get_build_price counts repeated parts and gives what is left", async () => {
    const result = await session.call("get_build_price", {
      build_list: { cpu: CPU, ram: [RAM, RAM] },
      budget: 10_000_000,
    });
    assert.deepEqual(withoutDates(result.structuredContent), {
      currency: "VND",
      total: 8_000_000,
      total_is_complete: true,
      budget: 10_000_000,
      budget_left: 2_000_000,
      within_budget: true,
      parts: [
        {
          ...{ product: "cpu", id: CPU, name: "Part 1", quantity: 1 },
          ...{ subtotal: 5_000_000, offer: priced(5_000_000) },
        },
        {
          ...{ product: "ram", id: RAM, name: "Part 2", quantity: 2 },
          ...{ subtotal: 3_000_000, offer: priced(1_500_000) },
        },
      ],
      no_price: [],
      not_found: [],
    });
  });

  it("get_build_price does not count the parts without a price in stock", async () => {
    const build_list = { cpu: CPU, psu: PSU, case: CASE, ssd: [id(9)] };
    const call = async (budget?: number) =>
      withoutDates(
        (await session.call("get_build_price", { build_list, budget })).structuredContent
      );

    const under = await call(6_000_000);
    assert.equal(under.total, 5_000_000);
    assert.equal(under.total_is_complete, false);
    assert.equal(under.within_budget, null);
    assert.deepEqual(under.no_price, [
      {
        ...{ product: "psu", id: PSU, name: "Part 3", quantity: 1 },
        last_offer: priced(1_000_000, false, 15),
      },
      { product: "case", id: CASE, name: "Part 4", quantity: 1 },
    ]);
    assert.deepEqual(under.not_found, [{ product: "ssd", id: id(9), quantity: 1 }]);

    const over = await call(4_000_000);
    assert.equal(over.budget_left, -1_000_000);
    assert.equal(over.within_budget, false);

    assert.equal("budget_left" in (await call()), false);
  });

  it("get_build_price refuses an empty build and slugs", async () => {
    const empty = await session.call("get_build_price", { build_list: { ram: [] } });
    assert.match(textOf(empty), /The build has no part/);
    const slug = await session.call("get_build_price", { build_list: { cpu: "ryzen-7" } });
    assert.match(textOf(slug), /not their slugs or names/);
    assert.equal(backend.requests.length, 0);
  });

  it("reports a backend error instead of a total", async () => {
    backend.respond((_req, res) => res.status(500).json({ message: "Internal server error" }));
    const result = await session.call("get_build_price", { build_list: { cpu: CPU } });
    assert.equal(result.isError, true);
    assert.equal(textOf(result), "The backend answered 500: Internal server error");
  });
});
