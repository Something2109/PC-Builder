import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import { connectClient, contextFor, MockBackend, startMockBackend, textOf } from "./helpers";

describe("part tools", () => {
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
    backend.respond((req, res) => res.json({ total: 0, list: [], path: req.path }));
  });

  it("list_parts rejects invalid product, search, price and pagination inputs", async () => {
    assert.equal((await session.call("list_parts", { product: "invalid" })).isError, true);
    assert.equal((await session.call("list_parts", { q: "" })).isError, true);
    assert.equal((await session.call("list_parts", { price_max: -1 })).isError, true);
    assert.equal((await session.call("list_parts", { page: 0 })).isError, true);
    assert.equal((await session.call("list_parts", { limit: 51 })).isError, true);
    assert.equal(backend.requests.length, 0);
  });

  it("get_part_details rejects empty ids and empty strings in ids", async () => {
    assert.equal(
      (await session.call("get_part_details", { product: "cpu", ids: [] })).isError,
      true
    );
    assert.equal(
      (await session.call("get_part_details", { product: "cpu", ids: [""] })).isError,
      true
    );
    assert.equal(backend.requests.length, 0);
  });

  it("get_part_details reports the first failure when every part fails", async () => {
    backend.respond((req, res) => {
      if (req.path.endsWith("/first")) {
        res.status(404).json({ message: "First missing" });
      } else {
        res.status(500).json({ message: "Second exploded" });
      }
    });

    const result = await session.call("get_part_details", {
      product: "cpu",
      ids: ["first", "second"],
    });
    assert.equal(result.isError, true);
    assert.equal(textOf(result), "The backend answered 404: First missing");
    assert.equal(backend.requests.length, 2);
  });

  it("list_filters rejects invalid product or filter value types", async () => {
    assert.equal((await session.call("list_filters", { product: "invalid" })).isError, true);
    assert.equal(
      (await session.call("list_filters", { product: "ram", filters: { active: true } })).isError,
      true
    );
    assert.equal(backend.requests.length, 0);
  });
});
