import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import { connectClient, contextFor, MockBackend, startMockBackend, textOf } from "./helpers";

describe("tools", () => {
  let backend: MockBackend;
  let session: Awaited<ReturnType<typeof connectClient>>;

  before(async () => {
    backend = await startMockBackend();
    session = await connectClient(contextFor(backend.url, 300));
  });

  after(async () => {
    await session.close();
    await backend.close();
  });

  beforeEach(() => {
    backend.requests.length = 0;
    backend.respond((req, res) => res.json({ total: 1, list: [{ path: req.path }] }));
  });

  it("registers every tool as read-only", async () => {
    const { tools } = await session.client.listTools();
    assert.deepEqual(tools.map((tool) => tool.name).sort(), [
      "get_article",
      "get_build_details",
      "get_build_price",
      "get_part_details",
      "get_part_prices",
      "get_suitable_parts",
      "list_articles",
      "list_filters",
      "list_parts",
      "validate_build",
    ]);
    for (const tool of tools) {
      assert.equal(tool.annotations?.readOnlyHint, true, tool.name);
    }
  });

  it("takes the build list schema from the shared package, without gpu", async () => {
    const { tools } = await session.client.listTools();
    const validate = tools.find((tool) => tool.name === "validate_build")!;
    const buildList = validate.inputSchema.properties!.build_list as {
      properties: Record<string, unknown>;
    };
    assert.ok(buildList.properties.cpu);
    assert.ok(buildList.properties.graphic_card);
    assert.equal(buildList.properties.gpu, undefined);
  });

  it("list_parts sends filters, search and a default page size", async () => {
    const result = await session.call("list_parts", {
      product: "cpu",
      q: "ryzen",
      filters: { socket: "AM5", brand: [1, 2] },
      sort_order: "desc",
    });

    assert.equal(result.isError, undefined);
    assert.deepEqual(result.structuredContent, { total: 1, list: [{ path: "/api/part/cpu" }] });
    assert.deepEqual(JSON.parse(textOf(result)), result.structuredContent);

    const [request] = backend.requests;
    assert.equal(request.method, "GET");
    assert.equal(request.path, "/api/part/cpu");
    assert.deepEqual(request.query, {
      socket: "AM5",
      brand: ["1", "2"],
      q: "ryzen",
      sort_order: "desc",
      limit: "10",
    });
  });

  it("list_parts and get_suitable_parts limit and sort by price", async () => {
    const price = { price_min: 0, price_max: 5000000, sort_key: "price", sort_order: "desc" };
    await session.call("list_parts", { product: "cpu", ...price });
    await session.call("get_suitable_parts", { product: "ram", build_list: {}, ...price });

    const query = {
      price_min: "0",
      price_max: "5000000",
      sort_key: "price",
      sort_order: "desc",
      limit: "10",
    };
    assert.deepEqual(
      backend.requests.map((request) => request.query),
      [query, query]
    );
  });

  it("list_parts searches every category without a product", async () => {
    await session.call("list_parts", { page: 2, limit: 5 });
    assert.equal(backend.requests[0].path, "/api/part");
    assert.deepEqual(backend.requests[0].query, { page: "2", limit: "5" });
  });

  it("refuses a page size above the maximum", async () => {
    const result = await session.call("list_parts", { limit: 500 });
    assert.equal(result.isError, true);
    assert.equal(backend.requests.length, 0);
  });

  it("get_part_details accepts a slug and encodes it", async () => {
    await session.call("get_part_details", { product: "gpu", ids: ["rtx 4090/oc"] });
    assert.equal(backend.requests[0].path, "/api/part/gpu/rtx%204090%2Foc");
  });

  it("get_part_details fetches each part once and lists the missing ones", async () => {
    backend.respond((req, res) => {
      if (req.path.endsWith("/missing")) {
        res.status(404).json({ statusCode: 404, message: "Cannot find cpu part" });
      } else {
        res.json({ id: req.path.split("/").pop() });
      }
    });

    const result = await session.call("get_part_details", {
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

  it("get_part_details takes at most 5 parts", async () => {
    const result = await session.call("get_part_details", {
      product: "cpu",
      ids: ["1", "2", "3", "4", "5", "6"],
    });
    assert.equal(result.isError, true);
    assert.equal(backend.requests.length, 0);
  });

  it("list_filters passes the filters for one or every category", async () => {
    await session.call("list_filters", { product: "ram", filters: { brand: 2 } });
    await session.call("list_filters", {});
    assert.deepEqual(
      backend.requests.map(({ path, query }) => ({ path, query })),
      [
        { path: "/api/part/filter/ram", query: { brand: "2" } },
        { path: "/api/part/filter", query: {} },
      ]
    );
  });

  it("list_articles only asks for published articles", async () => {
    await session.call("list_articles", { part: "cpu", topic: "guide" });
    await session.call("get_article", { id: "best-cpu-2026" });
    assert.deepEqual(
      backend.requests.map(({ path, query }) => ({ path, query })),
      [
        {
          path: "/api/article",
          query: { status: "published", part: "cpu", topic: "guide", limit: "10" },
        },
        { path: "/api/article/best-cpu-2026", query: {} },
      ]
    );
  });

  it("the build tools post the build list", async () => {
    const build_list = { cpu: "cpu-1", ram: ["ram-1", "ram-2"] };
    await session.call("get_build_details", { build_list });
    await session.call("validate_build", { build_list });
    await session.call("get_suitable_parts", {
      product: "mainboard",
      build_list,
      filters: { chipset: "B650" },
    });

    assert.deepEqual(
      backend.requests.map(({ method, path, body }) => ({ method, path, body })),
      [
        { method: "POST", path: "/api/build", body: build_list },
        { method: "POST", path: "/api/build/validate", body: build_list },
        { method: "POST", path: "/api/build/mainboard", body: build_list },
      ]
    );
    assert.deepEqual(backend.requests[2].query, { chipset: "B650", limit: "10" });
  });

  it("wraps a non-object answer", async () => {
    backend.respond((_req, res) => res.json([1, 2]));
    const result = await session.call("validate_build", { build_list: {} });
    assert.deepEqual(result.structuredContent, { result: [1, 2] });
  });

  it("reports a backend error with its status and message", async () => {
    backend.respond((_req, res) =>
      res.status(404).json({ statusCode: 404, message: "Cannot find cpu part" })
    );
    const result = await session.call("get_part_details", { product: "cpu", ids: ["nope"] });
    assert.equal(result.isError, true);
    assert.equal(textOf(result), "The backend answered 404: Cannot find cpu part");
  });

  it("joins validation messages from the backend", async () => {
    backend.respond((_req, res) =>
      res.status(400).json({ statusCode: 400, message: ["cpu is invalid", "ram is invalid"] })
    );
    const result = await session.call("validate_build", { build_list: {} });
    assert.equal(textOf(result), "The backend answered 400: cpu is invalid; ram is invalid");
  });

  it("gives up on a backend that does not answer", async () => {
    backend.respond(() => {});
    const result = await session.call("list_parts", {});
    assert.equal(result.isError, true);
    assert.equal(textOf(result), "The backend did not respond within 300ms.");
  });
});

describe("tools without a backend", () => {
  it("reports that the backend cannot be reached", async () => {
    // A port that was just free, so nothing listens on it.
    const closed = await startMockBackend();
    await closed.close();
    const session = await connectClient(contextFor(closed.url));
    try {
      const result = await session.call("list_parts", {});
      assert.equal(result.isError, true);
      assert.match(textOf(result), /^Could not reach the backend \(ECONNREFUSED\)\.$/);
    } finally {
      await session.close();
    }
  });
});
