import { z } from "zod";

/** A variable left empty, as in the example file, is the same as a missing one. */
const orDefault = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema);

/**
 * The variables the application reads with ConfigService: it does not start when one is wrong.
 * The connection to MySQL is in `models/sequelize.options.ts`, as the scripts need it too.
 */
export const EnvSchema = z.object({
  /** Signs the tokens of the sessions. */
  JWT_SECRET: z.string("JWT_SECRET is required.").min(1, "JWT_SECRET is required."),
  PORT: orDefault(z.coerce.number().int().min(0).max(65535).default(3000)),
  /** The address of the frontend when it is not the one of the backend, as without nginx. */
  FRONTEND_URL: orDefault(z.string().default("http://localhost:3000")),
  CRAWLER_SERVICE_URL: orDefault(z.string().default("http://crawler:5001")),
  /** Shared with the crawler. Without it, the endpoints of the crawler refuse every request. */
  CRAWLER_INGEST_TOKEN: orDefault(z.string().optional()),
  /** Whether to apply the migrations at the start: always, except for "false". */
  DB_MIGRATE: z
    .string()
    .optional()
    .transform((value) => value !== "false"),
});

export type Env = z.output<typeof EnvSchema>;
