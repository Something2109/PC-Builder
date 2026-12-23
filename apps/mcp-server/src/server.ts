import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { allPrompts } from "./prompts/build";
import { allResources } from "./resources/catalog";
import { allTools } from "./tools";
import { ToolContext } from "./tools/define";

export const SERVER_INFO = { name: "pc-builder", version: "2.0.0" };

const INSTRUCTIONS = `Tools for the PC Builder parts catalog, build checker and articles.
- The resource pc-builder://products lists the product categories and their filters.
- Find parts with list_parts. Call list_filters first to learn the filter keys and values of a category;
  brand and series filters take numeric IDs, which list_brands and list_series give.
- compare_parts puts the specifications of several parts side by side.
- A build list maps product categories to part IDs: one ID for most categories,
  a list of IDs for graphic_card, ram, ssd, hdd and fan.
- While building, use get_suitable_parts to find parts that fit the parts already chosen,
  and validate_build to check the finished list.
- The catalog has no prices.
- list_articles and get_article give the published guides.`;

/** Create an MCP server with every PC Builder tool, resource and prompt registered. */
export function createServer(context: ToolContext): McpServer {
  const server = new McpServer(SERVER_INFO, { instructions: INSTRUCTIONS });
  for (const register of [...allTools, ...allResources, ...allPrompts]) register(server, context);
  return server;
}
