import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import cors from "cors";
import express, { NextFunction, Request, Response } from "express";
import { timingSafeEqual } from "node:crypto";
import { Server } from "node:http";
import { AddressInfo } from "node:net";

import { Config } from "../config";
import { createServer } from "../server";
import { ToolContext } from "../tools/define";

export const MCP_PATH = "/mcp";
const SHUTDOWN_GRACE_MS = 10_000;

/** Answer with a JSON-RPC error, the shape MCP clients expect from this endpoint. */
function rpcError(res: Response, status: number, message: string) {
  res.status(status).json({ jsonrpc: "2.0", error: { code: -32000, message }, id: null });
}

function sameToken(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function requireToken(token: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const [scheme, given] = req.headers.authorization?.split(" ") ?? [];
    if (scheme?.toLowerCase() === "bearer" && given && sameToken(given, token)) {
      next();
      return;
    }
    res.setHeader("WWW-Authenticate", 'Bearer realm="pc-builder-mcp"');
    rpcError(res, 401, "Unauthorized");
  };
}

/** Refuse requests for unknown Host headers, which guards against DNS rebinding. */
function requireHost(allowedHosts: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (allowedHosts.includes(req.hostname.toLowerCase())) {
      next();
      return;
    }
    rpcError(res, 403, `Host not allowed: ${req.hostname}`);
  };
}

/**
 * The Streamable HTTP endpoint runs stateless: each POST gets its own server and
 * transport, so no session state is kept and any replica can answer any request.
 */
export function createHttpApp(config: Config, context: ToolContext) {
  const app = express();
  app.disable("x-powered-by");

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  const guards = [
    ...(config.allowedHosts ? [requireHost(config.allowedHosts)] : []),
    ...(config.authToken ? [requireToken(config.authToken)] : []),
  ];

  app.use(
    MCP_PATH,
    cors({
      exposedHeaders: ["Mcp-Session-Id", "WWW-Authenticate"],
      allowedHeaders: ["Content-Type", "Authorization", "Mcp-Protocol-Version", "Mcp-Session-Id"],
    }),
    ...guards
  );

  app.post(MCP_PATH, express.json({ limit: "1mb" }), async (req, res) => {
    const server = createServer(context);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });

    res.on("close", () => {
      void transport.close();
      void server.close();
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error("Failed to handle MCP request:", error);
      if (!res.headersSent) rpcError(res, 500, "Internal server error");
    }
  });

  // A stateless server has no stream to resume and no session to end.
  app.all(MCP_PATH, (_req, res) => {
    res.setHeader("Allow", "POST");
    rpcError(res, 405, "Method not allowed.");
  });

  return app;
}

export function startHttpServer(config: Config, context: ToolContext): Promise<Server> {
  if (!config.authToken) {
    console.error(
      "Warning: MCP_AUTH_TOKEN is not set, so anyone who can reach this port can use the server."
    );
  }

  const app = createHttpApp(config, context);

  return new Promise((resolve, reject) => {
    const server = app.listen(config.port, config.host, () => {
      const { port } = server.address() as AddressInfo;
      console.error(`PC Builder MCP server listening on http://${config.host}:${port}${MCP_PATH}`);
      resolve(server);
    });
    server.once("error", reject);
  });
}

/** Stop taking connections, let open requests finish, then force the rest closed. */
export function closeHttpServer(server: Server): Promise<void> {
  return new Promise((resolve) => {
    const force = setTimeout(() => server.closeAllConnections(), SHUTDOWN_GRACE_MS);
    force.unref();
    server.close(() => {
      clearTimeout(force);
      resolve();
    });
    server.closeIdleConnections();
  });
}
