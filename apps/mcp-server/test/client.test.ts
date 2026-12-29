import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import { BackendClient, BackendError, createBackendClient } from "../src/backend/client";
import { MockBackend, startMockBackend } from "./helpers";

describe("The backend client", () => {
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

  it("does not send again a request which is refused", async () => {
    mock.respond((_, res) => res.status(403).json({ message: "Forbidden" }));

    await assert.rejects(client.post("/build", {}), BackendError);
    assert.equal(mock.requests.length, 1);
  });
});
