import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { allTools } from "./tools";
import { ToolContext } from "./tools/define";

export const SERVER_INFO = { name: "pc-builder", version: "2.0.0" };

const INSTRUCTIONS = `Tools for the PC Builder parts catalog and build checker.
- Find parts with list_parts. Call list_filters first to learn the filter keys and values of a category.
- A build list maps product categories to part IDs: one ID for most categories,
  a list of IDs for graphic_card, ram, ssd, hdd and fan.
- While building, use get_suitable_parts to find parts that fit the parts already chosen,
  and validate_build to check the finished list.`;

/** Create an MCP server with every PC Builder tool registered. */
export function createServer(context: ToolContext): McpServer {
  const server = new McpServer(SERVER_INFO, { instructions: INSTRUCTIONS });
  for (const register of allTools) register(server, context);
  return server;
}
