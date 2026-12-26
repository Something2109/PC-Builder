# PC Builder MCP server

An [MCP](https://modelcontextprotocol.io) server that lets AI assistants search the PC Builder
parts catalog and check builds. Each tool calls the NestJS backend API and only reads data.

## Tools

| Tool                 | Backend call                        | What it does                                                 |
| -------------------- | ----------------------------------- | ------------------------------------------------------------ |
| `list_parts`         | `GET /part[/:product]`              | Search parts with filters, sorting and pagination            |
| `get_part_details`   | `GET /part/:product/:idOrSlug` × n  | Full specifications of 1 to 5 parts, to compare side by side |
| `list_filters`       | `GET /part/filter[/:product]`       | Filter keys of a category and the values they can take       |
| `get_build_details`  | `POST /build`                       | Summary of every part in a build list                        |
| `validate_build`     | `POST /build/validate`              | Compatibility problems in a build list                       |
| `get_suitable_parts` | `POST /build/:product`              | Parts of a category that fit the parts already selected      |
| `get_part_prices`    | `GET /retail/offers`                | Shops, prices, stock, dates and links of 1 to 20 parts       |
| `get_build_price`    | `GET /retail/offers`, `POST /build` | Total of a build, parts without a price, budget left         |
| `list_articles`      | `GET /article?status=published`     | Published guides and articles, newest first                  |
| `get_article`        | `GET /article/:idOrSlug`            | One article in full                                          |

Lists return 10 items per page unless `limit` is given, and at most 50. Every tool only reads
data.

Prices are in VND. The price of a part is its cheapest offer in stock, and a price not read again
for 14 days counts as out of stock. `list_parts` and `get_suitable_parts` take `price_min`,
`price_max` and `sort_key: "price"`; a price limit leaves out the parts without a price in stock.

`get_build_price` never counts a part without a price in stock: it lists it under `no_price`, and
`total_is_complete` is `false`. `within_budget` is then `null`, unless the total is already over
the budget.

`list_filters` gives a list of values for text attributes, `[min, max]` for numbers and
`{ id, name }` for brand and series. In `filters`, a single number means "at most", and brand
and series take the `id`.

## Prompts

- `plan_build` (`use_case`, optional `budget` and `preferences`): walks the model through
  choosing compatible parts with the tools, validating the result and adding up its price. With a
  `budget` in VND, it also splits the budget by use and searches in stock within the limits.
- `review_build` (`parts`): finds the listed parts, validates them and suggests fixes.

## Transports

- **Streamable HTTP** at `POST /mcp`. The endpoint is stateless: every request gets its own
  server, so no session is kept and several replicas can run behind a load balancer.
  `GET /health` answers `{ "status": "ok" }` for health checks.
- **stdio**, for clients that start the server as a local process.

## Configuration

| Variable             | Default                     | Meaning                                                      |
| -------------------- | --------------------------- | ------------------------------------------------------------ |
| `TRANSPORT`          | `http` if `PORT` is set     | `http` or `stdio`                                            |
| `PORT`               | `3012`                      | HTTP port                                                    |
| `HOST`               | `0.0.0.0`                   | HTTP bind address                                            |
| `BACKEND_URL`        | `http://localhost:5000/api` | Base URL of the backend API                                  |
| `BACKEND_TIMEOUT_MS` | `15000`                     | Time limit for one backend call                              |
| `MCP_AUTH_TOKEN`     | unset                       | When set, requests must send `Authorization: Bearer <token>` |

Invalid values stop the server at startup with a message naming the variable.

## Running

```bash
# stdio
npm run start --workspace=apps/mcp-server

# HTTP on port 3012
PORT=3012 npm run start --workspace=apps/mcp-server

npm test --workspace=apps/mcp-server
```

In Docker Compose the server is published on `http://localhost:5002/mcp`. The production
profile requires `MCP_AUTH_TOKEN`.

A client configuration for the HTTP transport looks like this:

```json
{
  "mcpServers": {
    "pc-builder": {
      "type": "http",
      "url": "http://localhost:5002/mcp",
      "headers": { "Authorization": "Bearer <MCP_AUTH_TOKEN>" }
    }
  }
}
```

## Layout

```
src/
  index.ts            entry point: loads the config, starts a transport, handles shutdown
  config.ts           environment variables, validated with zod
  server.ts           createServer(): server info, instructions and tool registration
  backend/client.ts   fetch-based backend client with timeouts and readable errors
  tools/define.ts     defineTool(): shared result shape and error handling
  tools/schemas.ts    input schemas shared by the tools (build list from @pc-builder/shared)
  tools/parts.ts      list_parts, get_part_details, list_filters
  tools/build.ts      get_build_details, validate_build, get_suitable_parts
  tools/prices.ts     get_part_prices, get_build_price
  tools/articles.ts   list_articles, get_article
  prompts/            plan_build, review_build
  transports/http.ts  Streamable HTTP app, bearer token check, graceful close
  transports/stdio.ts stdio transport
test/                 node:test suites against a mock backend
```

To add a tool, write it with `defineTool` in `tools/` and add it to the list in `tools/index.ts`.
Prompts are registered the same way, from the list in `prompts/build.ts`.
