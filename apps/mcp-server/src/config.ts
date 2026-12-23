import { z } from "zod";

/** Treat unset and empty environment variables the same way. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const EnvSchema = z.object({
  TRANSPORT: optional(z.enum(["http", "stdio"])),
  PORT: optional(z.coerce.number().int().min(0).max(65535)),
  HOST: optional(z.string()),
  BACKEND_URL: optional(z.url()),
  BACKEND_TIMEOUT_MS: optional(z.coerce.number().int().positive()),
  MCP_AUTH_TOKEN: optional(z.string()),
  MCP_ALLOWED_HOSTS: optional(z.string()),
});

export interface Config {
  transport: "http" | "stdio";
  port: number;
  host: string;
  backendUrl: string;
  backendTimeoutMs: number;
  /** When set, every HTTP request must send `Authorization: Bearer <token>`. */
  authToken?: string;
  /** When set, requests whose Host header is not in the list are refused. */
  allowedHosts?: string[];
}

export const DEFAULT_PORT = 3012;
export const DEFAULT_BACKEND_URL = "http://localhost:5000/api";
export const DEFAULT_BACKEND_TIMEOUT_MS = 15_000;

/**
 * Read and validate the server configuration from the environment.
 * Without TRANSPORT the server uses HTTP when PORT is set, otherwise stdio.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid MCP server configuration: ${issues}`);
  }

  const vars = parsed.data;
  const allowedHosts = vars.MCP_ALLOWED_HOSTS?.split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);

  return {
    transport: vars.TRANSPORT ?? (vars.PORT === undefined ? "stdio" : "http"),
    port: vars.PORT ?? DEFAULT_PORT,
    host: vars.HOST ?? "0.0.0.0",
    backendUrl: (vars.BACKEND_URL ?? DEFAULT_BACKEND_URL).replace(/\/+$/, ""),
    backendTimeoutMs: vars.BACKEND_TIMEOUT_MS ?? DEFAULT_BACKEND_TIMEOUT_MS,
    authToken: vars.MCP_AUTH_TOKEN,
    allowedHosts: allowedHosts?.length ? allowedHosts : undefined,
  };
}
