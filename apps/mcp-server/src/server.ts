import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { allPrompts } from "./prompts/build";
import { allTools } from "./tools";
import { ToolContext } from "./tools/define";

const SERVER_INFO = { name: "pc-builder", version: "2.0.0" };

const INSTRUCTIONS = `Tools for the PC Builder parts catalog, build checker and articles.
- Find parts with list_parts. Call list_filters first to learn the filter keys and values of a category;
  brand and series filters take the numeric id that list_filters gives with each name.
- get_part_details takes several IDs to compare parts side by side.
- A build list maps product categories to part IDs: one ID for most categories,
  a list of IDs for graphic_card, ram, ssd, hdd and fan.
- While building, use get_suitable_parts to find parts that fit the parts already chosen,
  and validate_build to check the finished list.
- Prices are in VND, from the shops. list_parts and get_suitable_parts can limit and sort by price,
  get_part_prices gives the shops of some parts, and get_build_price adds up a build for a budget.
  Some parts have no price: say so, and never invent or estimate one.
- list_articles and get_article give the published guides.`;

/** Create an MCP server with every PC Builder tool and prompt registered. */
export function createServer(context: ToolContext): McpServer {
  const server = new McpServer(SERVER_INFO, { instructions: INSTRUCTIONS });
  for (const register of [...allTools, ...allPrompts]) register(server, context);
  return server;
}
