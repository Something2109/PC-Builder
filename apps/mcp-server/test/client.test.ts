import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import { BackendClient, BackendError, createBackendClient } from "../src/backend/client";
import { MockBackend, startMockBackend } from "./helpers";

describe("The CSRF token of the backend client", () => {
  let mock: MockBackend;
  let client: BackendClient;

  before(async () => {
    mock = await startMockBackend();
  });
  after(() => mock.close());
  beforeEach(() => {
    mock.requests.length = 0;
    client = createBackendClient({ baseUrl: mock.url, timeoutMs: 2_000 });
  });

  it("asks for one token for all the POST requests, and none for GET", async () => {
    const before = mock.tokensGiven();
    await client.get("/part");
    assert.equal(mock.tokensGiven(), before);

    await Promise.all([client.post("/build", {}), client.post("/build/validate", {})]);
    await client.post("/build/cpu", {});
    assert.equal(mock.tokensGiven(), before + 1);
    assert.equal(mock.requests.length, 4);
  });

  it("asks for a new token when the old one is refused", async () => {
    await client.post("/build", {});
    mock.expireToken();

    await client.post("/build/validate", { cpu: "a" });
    assert.deepEqual(mock.requests.at(-1)?.body, { cpu: "a" });
  });

  it("does not send again a request refused for another reason", async () => {
    mock.respond((_, res) => res.status(403).json({ message: "Forbidden" }));

    await assert.rejects(client.post("/build", {}), BackendError);
    assert.equal(mock.requests.length, 1);
  });
});
