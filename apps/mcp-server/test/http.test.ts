import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import assert from "node:assert/strict";
import { request, Server } from "node:http";
import { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";

import { Config, loadConfig } from "../src/config";
import { closeHttpServer, startHttpServer } from "../src/transports/http";
import { contextFor, MockBackend, startMockBackend } from "./helpers";

const TOKEN = "test-token";

async function start(backend: MockBackend, overrides: Partial<Config>) {
  const config: Config = {
    ...loadConfig({ TRANSPORT: "http" }),
    host: "127.0.0.1",
    port: 0,
    ...overrides,
  };
  const server = await startHttpServer(config, contextFor(backend.url));
  const { port } = server.address() as AddressInfo;
  return { server, base: `http://127.0.0.1:${port}` };
}

async function connect(base: string, token?: string) {
  const client = new Client({ name: "test-client", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(new URL(`${base}/mcp`), {
    requestInit: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  });
  await client.connect(transport);
  return client;
}

/** Send a request with a chosen Host header, which fetch does not allow. */
function postWithHost(base: string, host: string): Promise<number> {
  const url = new URL(`${base}/mcp`);
  return new Promise((resolve, reject) => {
    const req = request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: "POST",
        headers: { host },
      },
      (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      }
    );
    req.on("error", reject);
    req.end();
  });
}

describe("HTTP transport with a token", () => {
  let backend: MockBackend;
  let server: Server;
  let base: string;

  before(async () => {
    backend = await startMockBackend();
    ({ server, base } = await start(backend, { authToken: TOKEN }));
  });

  after(async () => {
    await closeHttpServer(server);
    await backend.close();
  });

  it("answers the health check without a token", async () => {
    const response = await fetch(`${base}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
  });

  it("refuses requests without the token", async () => {
    const response = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(response.status, 401);
    assert.match(response.headers.get("www-authenticate") ?? "", /^Bearer/);
  });

  it("refuses a wrong token", async () => {
    await assert.rejects(connect(base, "wrong-token"));
  });

  it("serves tools to a client with the token", async () => {
    const client = await connect(base, TOKEN);
    try {
      const { tools } = await client.listTools();
      assert.equal(tools.length, 11);

      const result = await client.callTool({ name: "list_parts", arguments: { product: "cpu" } });
      assert.deepEqual(result.structuredContent, { total: 1, list: [{ path: "/api/part/cpu" }] });
    } finally {
      await client.close();
    }
  });

  it("answers GET and DELETE with 405, as a stateless server", async () => {
    for (const method of ["GET", "DELETE"]) {
      const response = await fetch(`${base}/mcp`, {
        method,
        headers: { authorization: `Bearer ${TOKEN}` },
      });
      assert.equal(response.status, 405, method);
    }
  });
});

describe("HTTP transport with allowed hosts", () => {
  let backend: MockBackend;
  let server: Server;
  let base: string;

  before(async () => {
    backend = await startMockBackend();
    ({ server, base } = await start(backend, { allowedHosts: ["127.0.0.1"] }));
  });

  after(async () => {
    await closeHttpServer(server);
    await backend.close();
  });

  it("serves an allowed host without a token when none is set", async () => {
    const client = await connect(base);
    try {
      assert.equal((await client.listTools()).tools.length, 11);
    } finally {
      await client.close();
    }
  });

  it("refuses other hosts", async () => {
    assert.equal(await postWithHost(base, "evil.example.com"), 403);
  });
});
