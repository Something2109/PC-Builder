import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import { connectClient, contextFor, MockBackend, startMockBackend } from "./helpers";

describe("build tools", () => {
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

  it("get_build_details accepts an empty build list and strips gpu", async () => {
    await session.call("get_build_details", { build_list: {} });
    await session.call("get_build_details", { build_list: { cpu: "cpu-1", gpu: "bare-gpu" } });

    assert.deepEqual(
      backend.requests.map(({ method, path, body }) => ({ method, path, body })),
      [
        { method: "POST", path: "/api/build", body: {} },
        { method: "POST", path: "/api/build", body: { cpu: "cpu-1" } },
      ]
    );
  });

  it("get_build_details and validate_build reject mismatched category shapes", async () => {
    assert.equal(
      (await session.call("get_build_details", { build_list: { cpu: ["cpu-1"] } })).isError,
      true
    );
    assert.equal(
      (await session.call("validate_build", { build_list: { ram: "ram-1" } })).isError,
      true
    );
    assert.equal(backend.requests.length, 0);
  });

  it("get_suitable_parts posts the build list with flattened filters, pagination and search", async () => {
    const build_list = { cpu: "cpu-1", ram: ["ram-1"] };
    await session.call("get_suitable_parts", {
      product: "mainboard",
      build_list,
      q: "b650",
      filters: { socket: "AM5", brand: [1, 2] },
      price_min: 2_000_000,
      price_max: 6_000_000,
      sort_key: "price",
      sort_order: "asc",
      page: 2,
      limit: 20,
    });

    const [request] = backend.requests;
    assert.equal(request.method, "POST");
    assert.equal(request.path, "/api/build/mainboard");
    assert.deepEqual(request.body, build_list);
    assert.deepEqual(request.query, {
      socket: "AM5",
      brand: ["1", "2"],
      q: "b650",
      price_min: "2000000",
      price_max: "6000000",
      sort_key: "price",
      sort_order: "asc",
      page: "2",
      limit: "20",
    });
  });

  it("get_suitable_parts rejects invalid arguments without calling the backend", async () => {
    assert.equal(
      (await session.call("get_suitable_parts", { product: "invalid", build_list: {} })).isError,
      true
    );
    assert.equal(
      (await session.call("get_suitable_parts", { product: "ram", build_list: {}, limit: 51 }))
        .isError,
      true
    );
    assert.equal(
      (await session.call("get_suitable_parts", { product: "ram", build_list: {}, price_min: -1 }))
        .isError,
      true
    );
    assert.equal(
      (
        await session.call("get_suitable_parts", {
          product: "ram",
          build_list: {},
          sort_order: "up",
        })
      ).isError,
      true
    );
    assert.equal(backend.requests.length, 0);
  });
});
