import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import express, { Request, Response } from "express";
import { AddressInfo } from "node:net";

import { createBackendClient } from "../src/backend/client";
import { createServer } from "../src/server";
import { ToolContext } from "../src/tools/define";

export interface RecordedRequest {
  method: string;
  path: string;
  query: Record<string, unknown>;
  body: unknown;
}

export interface MockBackend {
  url: string;
  requests: RecordedRequest[];
  /** Set how the next requests are answered; the default echoes the request. */
  respond: (handler: (req: Request, res: Response) => void) => void;
  /** How many CSRF tokens were given. These requests are not recorded. */
  tokensGiven: () => number;
  /** Refuse the tokens given until now, as after a restart with a new secret. */
  expireToken: () => void;
  close: () => Promise<void>;
}

/**
 * A stand-in for the NestJS API that records every request it gets.
 * Like the real one, it refuses a POST without the CSRF token.
 */
export async function startMockBackend(): Promise<MockBackend> {
  const requests: RecordedRequest[] = [];
  let handler = (req: Request, res: Response) => {
    res.json({ total: 1, list: [{ path: req.path }] });
  };

  const app = express();
  let given = 0;
  let valid = "";
  app.use(express.json());
  app.get("/api/auth/csrf", (_, res) => {
    valid = `token|${++given}`;
    res.cookie("CSRF_Token", valid, { secure: true, sameSite: "lax" }).status(204).end();
  });
  app.use((req, res, next) => {
    const cookie = `CSRF_Token=${encodeURIComponent(valid)}`;
    const trusted = valid && req.headers.cookie === cookie && req.get("x-csrf-token") === valid;
    if (req.method === "GET" || trusted) return next();
    res.status(403).json({ statusCode: 403, message: "Invalid CSRF token." });
  });
  app.use((req, res) => {
    requests.push({ method: req.method, path: req.path, query: req.query, body: req.body });
    handler(req, res);
  });

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${port}/api`,
    requests,
    respond: (next) => (handler = next),
    tokensGiven: () => given,
    expireToken: () => (valid = ""),
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

export function contextFor(baseUrl: string, timeoutMs = 2_000): ToolContext {
  return { backend: createBackendClient({ baseUrl, timeoutMs }) };
}

/** Connect an MCP client to a fresh server over an in-memory transport. */
export async function connectClient(context: ToolContext) {
  const server = createServer(context);
  const client = new Client({ name: "test-client", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

  return {
    client,
    call: async (name: string, args: Record<string, unknown>) =>
      (await client.callTool({ name, arguments: args })) as CallToolResult,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

export function textOf(result: CallToolResult): string {
  const [first] = result.content;
  return first?.type === "text" ? first.text : "";
}
