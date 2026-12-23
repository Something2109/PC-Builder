# PC Builder MCP server

An [MCP](https://modelcontextprotocol.io) server that lets AI assistants search the PC Builder
parts catalog and check builds. Each tool calls the NestJS backend API and only reads data.

## Tools

| Tool                 | Backend call                          | What it does                                            |
| -------------------- | ------------------------------------- | ------------------------------------------------------- |
| `list_parts`         | `GET /part[/:product]`                | Search parts with filters, sorting and pagination       |
| `get_part_details`   | `GET /part/:product/:idOrSlug`        | Full specifications of one part                         |
| `compare_parts`      | `GET /part/:product/:idOrSlug` × n    | Specifications of 2 to 5 parts side by side             |
| `list_filters`       | `GET /part/filter[/:product[/:attr]]` | Filter keys of a category and the values they can take  |
| `list_brands`        | `GET /brand`                          | Brand IDs, which the `brand` filter uses                |
| `list_series`        | `GET /series`                         | Series IDs, optionally for one brand                    |
| `get_build_details`  | `POST /build`                         | Details of every part in a build list                   |
| `validate_build`     | `POST /build/validate`                | Compatibility problems in a build list                  |
| `get_suitable_parts` | `POST /build/:product`                | Parts of a category that fit the parts already selected |
| `list_articles`      | `GET /article?status=published`       | Published guides and articles                           |
| `get_article`        | `GET /article/:idOrSlug`              | One article in full                                     |

Part and article lists return 10 items per page unless `limit` is given, brand and series lists 50;
`limit` is at most 50. Every tool only reads data. The catalog has no prices.

## Resources and prompts

- Resource `pc-builder://products`: every product category with its label, whether a build list
  takes one ID or a list of IDs for it, and its filter attributes. Built from `@pc-builder/shared`.
- Prompt `plan_build` (`use_case`, optional `budget` and `preferences`): walks the model through
  choosing compatible parts with the tools and validating the result.
- Prompt `review_build` (`parts`): finds the listed parts, validates them and suggests fixes.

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
| `MCP_ALLOWED_HOSTS`  | unset                       | Comma-separated Host names to accept, against DNS rebinding  |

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
  tools/parts.ts      list_parts, get_part_details, compare_parts, list_filters
  tools/catalog.ts    list_brands, list_series
  tools/build.ts      get_build_details, validate_build, get_suitable_parts
  tools/articles.ts   list_articles, get_article
  resources/          pc-builder://products
  prompts/            plan_build, review_build
  transports/http.ts  Streamable HTTP app, auth and Host checks, graceful close
  transports/stdio.ts stdio transport
test/                 node:test suites against a mock backend
```

To add a tool, write it with `defineTool` in `tools/` and add it to the list in `tools/index.ts`.
Resources and prompts are registered the same way, from the lists in `resources/` and `prompts/`.
