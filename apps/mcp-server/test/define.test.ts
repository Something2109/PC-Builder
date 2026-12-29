import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import { BackendError, createBackendClient } from "../src/backend/client";
import { defineTool, failure, Registrar, success } from "../src/tools/define";
import { textOf } from "./helpers";

async function connectTool(registrar: Registrar) {
  const server = new McpServer({ name: "test-server", version: "1.0.0" });
  const backend = createBackendClient({ baseUrl: "http://127.0.0.1:1/api", timeoutMs: 100 });
  registrar(server, { backend });

  const client = new Client({ name: "test-client", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

  return {
    client,
    call: async (name: string, args: Record<string, unknown> = {}) =>
      (await client.callTool({ name, arguments: args })) as CallToolResult,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

describe("define helpers", () => {
  it("success returns plain objects directly as structuredContent and JSON text", () => {
    const result = success({ total: 2, ok: true });
    assert.equal(result.isError, undefined);
    assert.deepEqual(result.structuredContent, { total: 2, ok: true });
    assert.equal(textOf(result), JSON.stringify({ total: 2, ok: true }));
  });

  it("success wraps non-object values under result and preserves falsy values", () => {
    assert.deepEqual(success([1, 2]).structuredContent, { result: [1, 2] });
    assert.deepEqual(success("hello").structuredContent, { result: "hello" });
    assert.deepEqual(success(0).structuredContent, { result: 0 });
    assert.deepEqual(success(false).structuredContent, { result: false });
    assert.deepEqual(success(null).structuredContent, { result: null });
    assert.deepEqual(success(undefined).structuredContent, { result: null });
  });

  it("failure returns an error result with the message", () => {
    const result = failure("Something went wrong");
    assert.deepEqual(result, {
      isError: true,
      content: [{ type: "text", text: "Something went wrong" }],
    });
  });
});

describe("defineTool", () => {
  it("registers read-only annotations by default and allows overrides", async () => {
    const tool = defineTool({
      name: "echo_tool",
      title: "Echo tool",
      description: "Echoes a value.",
      inputSchema: z.object({ value: z.string() }),
      annotations: { openWorldHint: true },
      handler: async ({ value }) => ({ value }),
    });

    const session = await connectTool(tool);
    try {
      const { tools } = await session.client.listTools();
      assert.equal(tools.length, 1);
      assert.equal(tools[0].name, "echo_tool");
      assert.equal(tools[0].title, "Echo tool");
      assert.equal(tools[0].description, "Echoes a value.");
      assert.deepEqual(tools[0].annotations, {
        title: "Echo tool",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      });

      const result = await session.call("echo_tool", { value: "hi" });
      assert.equal(result.isError, undefined);
      assert.deepEqual(result.structuredContent, { value: "hi" });
    } finally {
      await session.close();
    }
  });

  it("returns BackendError messages as tool errors without logging", async () => {
    const tool = defineTool({
      name: "backend_fail",
      title: "Backend fail",
      description: "Throws a BackendError.",
      inputSchema: z.object({}),
      handler: async () => {
        throw new BackendError("The backend answered 404: Not found", 404);
      },
    });

    const logged: unknown[][] = [];
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      logged.push(args);
    };

    const session = await connectTool(tool);
    try {
      const result = await session.call("backend_fail");
      assert.equal(result.isError, true);
      assert.equal(textOf(result), "The backend answered 404: Not found");
      assert.equal(logged.length, 0);
    } finally {
      await session.close();
      console.error = originalError;
    }
  });

  it("logs unexpected errors and returns a generic message without internal details", async () => {
    const boom = new Error("secret database password");
    const tool = defineTool({
      name: "unexpected_fail",
      title: "Unexpected fail",
      description: "Throws a generic Error.",
      inputSchema: z.object({}),
      handler: async () => {
        throw boom;
      },
    });

    const logged: unknown[][] = [];
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      logged.push(args);
    };

    const session = await connectTool(tool);
    try {
      const result = await session.call("unexpected_fail");
      assert.equal(result.isError, true);
      assert.equal(textOf(result), "The unexpected_fail tool failed unexpectedly.");
      assert.equal(logged.length, 1);
      assert.equal(logged[0][0], "Tool unexpected_fail failed:");
      assert.equal(logged[0][1], boom);
    } finally {
      await session.close();
      console.error = originalError;
    }
  });
});
