import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { loadConfig } from "../src/config";

describe("loadConfig", () => {
  it("uses stdio and the defaults when nothing is set", () => {
    assert.deepEqual(loadConfig({}), {
      transport: "stdio",
      port: 3012,
      host: "0.0.0.0",
      backendUrl: "http://localhost:5000/api",
      backendTimeoutMs: 15_000,
      authToken: undefined,
    });
  });

  it("uses HTTP when a port is set", () => {
    const config = loadConfig({ PORT: "8080" });
    assert.equal(config.transport, "http");
    assert.equal(config.port, 8080);
  });

  it("treats empty values as unset", () => {
    const config = loadConfig({ TRANSPORT: "", MCP_AUTH_TOKEN: "" });
    assert.equal(config.transport, "stdio");
    assert.equal(config.authToken, undefined);
  });

  it("trims the trailing slash of the backend URL", () => {
    const config = loadConfig({ BACKEND_URL: "http://nestjs:3000/api/" });
    assert.equal(config.backendUrl, "http://nestjs:3000/api");
  });

  it("rejects the removed SSE transport and bad numbers", () => {
    assert.throws(() => loadConfig({ TRANSPORT: "sse" }), /TRANSPORT/);
    assert.throws(() => loadConfig({ PORT: "abc" }), /PORT/);
    assert.throws(() => loadConfig({ BACKEND_URL: "not a url" }), /BACKEND_URL/);
  });
});
