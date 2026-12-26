import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { createServer } from "../server";
import { ToolContext } from "../tools/define";

/** Serve over stdin/stdout. Logs must go to stderr so they do not corrupt the protocol. */
export async function startStdioServer(context: ToolContext): Promise<McpServer> {
  const server = createServer(context);
  await server.connect(new StdioServerTransport());
  console.error("PC Builder MCP server running on stdio");
  return server;
}
