import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import { PRODUCTS_URI, ProductCategory } from "../src/resources/catalog";
import { connectClient, contextFor, MockBackend, startMockBackend, textOf } from "./helpers";

describe("catalog, article and comparison tools", () => {
  let backend: MockBackend;
  let session: Awaited<ReturnType<typeof connectClient>>;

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
    backend.respond((req, res) => res.json({ path: req.path }));
  });

  it("list_brands and list_series return a full page by default", async () => {
    await session.call("list_brands", {});
    await session.call("list_series", { brand_id: 3, page: 2 });

    assert.deepEqual(
      backend.requests.map(({ path, query }) => ({ path, query })),
      [
        { path: "/api/brand", query: { limit: "50" } },
        { path: "/api/series", query: { brandId: "3", page: "2", limit: "50" } },
      ]
    );
  });

  it("list_articles only asks for published articles", async () => {
    await session.call("list_articles", { part: "cpu", topic: "guide" });
    assert.equal(backend.requests[0].path, "/api/article");
    assert.deepEqual(backend.requests[0].query, {
      status: "published",
      part: "cpu",
      topic: "guide",
      limit: "10",
    });
  });

  it("get_article reads by slug", async () => {
    await session.call("get_article", { id: "best-cpu-2026" });
    assert.equal(backend.requests[0].path, "/api/article/best-cpu-2026");
  });

  it("compare_parts fetches each part once and lists the missing ones", async () => {
    backend.respond((req, res) => {
      if (req.path.endsWith("/missing")) {
        res.status(404).json({ statusCode: 404, message: "Cannot find cpu part" });
      } else {
        res.json({ id: req.path.split("/").pop() });
      }
    });

    const result = await session.call("compare_parts", {
      product: "cpu",
      ids: ["a", "b", "a", "missing"],
    });

    assert.equal(result.isError, undefined);
    assert.equal(backend.requests.length, 3);
    assert.deepEqual(result.structuredContent, {
      parts: [{ id: "a" }, { id: "b" }],
      not_found: [{ id: "missing", error: "The backend answered 404: Cannot find cpu part" }],
    });
  });

  it("compare_parts fails when no part is found", async () => {
    backend.respond((_req, res) => res.status(404).json({ message: "Not found" }));
    const result = await session.call("compare_parts", { product: "cpu", ids: ["x", "y"] });
    assert.equal(result.isError, true);
    assert.equal(textOf(result), "The backend answered 404: Not found");
  });

  it("compare_parts needs at least two parts", async () => {
    const result = await session.call("compare_parts", { product: "cpu", ids: ["a"] });
    assert.equal(result.isError, true);
    assert.equal(backend.requests.length, 0);
  });
});

describe("resources and prompts", () => {
  let session: Awaited<ReturnType<typeof connectClient>>;

  before(async () => {
    session = await connectClient(contextFor("http://127.0.0.1:9/api"));
  });

  after(async () => {
    await session.close();
  });

  it("lists the product categories with build slots and filters", async () => {
    const { resources } = await session.client.listResources();
    assert.deepEqual(
      resources.map((resource) => resource.uri),
      [PRODUCTS_URI]
    );

    const { contents } = await session.client.readResource({ uri: PRODUCTS_URI });
    const { categories } = JSON.parse((contents[0] as { text: string }).text) as {
      categories: ProductCategory[];
    };
    const byProduct = Object.fromEntries(
      categories.map((category) => [category.product, category])
    );

    assert.equal(categories.length, 15);
    assert.equal(byProduct.cpu.build_slot, "single");
    assert.equal(byProduct.ram.build_slot, "list");
    assert.equal(byProduct.gpu.build_slot, null);
    assert.ok(byProduct.cpu.filters.some((filter) => filter.key === "socket"));
  });

  it("offers the plan_build and review_build prompts", async () => {
    const { prompts } = await session.client.listPrompts();
    assert.deepEqual(prompts.map((prompt) => prompt.name).sort(), ["plan_build", "review_build"]);

    const plan = await session.client.getPrompt({
      name: "plan_build",
      arguments: { use_case: "1440p gaming", budget: "1500 USD" },
    });
    const text = (plan.messages[0].content as { text: string }).text;
    assert.match(text, /Use case: 1440p gaming/);
    assert.match(text, /Budget: 1500 USD/);
    assert.doesNotMatch(text, /Preferences:/);
    assert.match(text, /validate_build/);
  });
});
