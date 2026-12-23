import { createBackendClient } from "./backend/client";
import { loadConfig } from "./config";
import { ToolContext } from "./tools/define";
import { closeHttpServer, startHttpServer } from "./transports/http";
import { startStdioServer } from "./transports/stdio";

async function main() {
  const config = loadConfig();
  const context: ToolContext = {
    backend: createBackendClient({
      baseUrl: config.backendUrl,
      timeoutMs: config.backendTimeoutMs,
    }),
  };

  let close: () => Promise<void>;
  if (config.transport === "http") {
    const server = await startHttpServer(config, context);
    close = () => closeHttpServer(server);
  } else {
    const server = await startStdioServer(context);
    close = () => server.close();
  }

  let closing = false;
  const shutdown = (signal: NodeJS.Signals) => {
    if (closing) return;
    closing = true;
    console.error(`Received ${signal}, shutting down`);
    close()
      .catch((error) => console.error("Error during shutdown:", error))
      .finally(() => process.exit(0));
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error("Fatal error running MCP server:", error);
  process.exit(1);
});
