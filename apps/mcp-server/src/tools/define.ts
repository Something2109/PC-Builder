import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult, ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";
import type { z } from "zod";

import { BackendClient, BackendError } from "../backend/client";

/** A problem with the arguments the model passed; its message is shown as the tool result. */
export class ToolInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToolInputError";
  }
}

export interface ToolContext {
  backend: BackendClient;
}

export interface ToolDefinition<Input extends z.ZodObject> {
  name: string;
  title: string;
  description: string;
  inputSchema: Input;
  annotations?: ToolAnnotations;
  handler: (input: z.infer<Input>, context: ToolContext) => Promise<unknown>;
}

/** Adds a tool to a server. Kept generic so each tool keeps its own input type. */
export type ToolRegistrar = (server: McpServer, context: ToolContext) => void;

/** Every tool here only reads the PC Builder catalog. */
const READ_ONLY: ToolAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

function toStructured(data: unknown): Record<string, unknown> {
  if (data && typeof data === "object" && !Array.isArray(data)) {
    return data as Record<string, unknown>;
  }
  return { result: data ?? null };
}

export function success(data: unknown): CallToolResult {
  const structuredContent = toStructured(data);
  return {
    content: [{ type: "text", text: JSON.stringify(structuredContent) }],
    structuredContent,
  };
}

export function failure(message: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}

/**
 * Wrap a handler so that every tool returns the same result shape:
 * backend errors become readable tool errors, other errors are logged
 * and reported without internal details.
 */
export function defineTool<Input extends z.ZodObject>(
  definition: ToolDefinition<Input>
): ToolRegistrar {
  return (server, context) => {
    server.registerTool(
      definition.name,
      {
        title: definition.title,
        description: definition.description,
        // Widened so the SDK callback type resolves; the handler keeps the precise type.
        inputSchema: definition.inputSchema as z.ZodObject,
        annotations: { title: definition.title, ...READ_ONLY, ...definition.annotations },
      },
      // The SDK has already validated the arguments against inputSchema.
      async (input: unknown) => {
        try {
          return success(await definition.handler(input as z.infer<Input>, context));
        } catch (error) {
          if (error instanceof BackendError || error instanceof ToolInputError) {
            return failure(error.message);
          }
          console.error(`Tool ${definition.name} failed:`, error);
          return failure(`The ${definition.name} tool failed unexpectedly.`);
        }
      }
    );
  };
}
