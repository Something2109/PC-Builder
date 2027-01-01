import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import { connectClient, contextFor, MockBackend, startMockBackend, textOf } from "./helpers";

describe("article tools", () => {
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

  it("list_articles defaults to published status and page limit 10", async () => {
    await session.call("list_articles", {});

    assert.deepEqual(
      backend.requests.map(({ method, path, query }) => ({ method, path, query })),
      [{ method: "GET", path: "/api/article", query: { status: "published", limit: "10" } }]
    );
  });

  it("list_articles forwards part, topic, tag, page and limit", async () => {
    await session.call("list_articles", {
      part: "ram",
      topic: "buying-guide",
      tag: ["ddr5", "ram"],
      page: 2,
      limit: 5,
    });

    assert.deepEqual(backend.requests[0].query, {
      status: "published",
      part: "ram",
      topic: "buying-guide",
      tag: ["ddr5", "ram"],
      page: "2",
      limit: "5",
    });
  });

  it("list_articles rejects invalid inputs without calling the backend", async () => {
    assert.equal((await session.call("list_articles", { part: "invalid" })).isError, true);
    assert.equal((await session.call("list_articles", { topic: "" })).isError, true);
    assert.equal((await session.call("list_articles", { tag: "ddr5" })).isError, true);
    assert.equal((await session.call("list_articles", { page: 0 })).isError, true);
    assert.equal((await session.call("list_articles", { limit: 0 })).isError, true);
    assert.equal((await session.call("list_articles", { limit: 51 })).isError, true);
    assert.equal(backend.requests.length, 0);
  });

  it("get_article encodes the id or slug in the path", async () => {
    await session.call("get_article", { id: "ram guide/ddr5" });

    assert.equal(backend.requests[0].method, "GET");
    assert.equal(backend.requests[0].path, "/api/article/ram%20guide%2Fddr5");
  });

  it("get_article rejects an empty id and propagates backend 404 errors", async () => {
    const empty = await session.call("get_article", { id: "" });
    assert.equal(empty.isError, true);
    assert.equal(backend.requests.length, 0);

    backend.respond((_req, res) =>
      res.status(404).json({ statusCode: 404, message: "Article not found" })
    );
    const missing = await session.call("get_article", { id: "missing" });
    assert.equal(missing.isError, true);
    assert.equal(textOf(missing), "The backend answered 404: Article not found");
  });
});
