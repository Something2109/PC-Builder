/**
 * Load the settings of the commands from `.env`, in this folder or at the root of the repository.
 * It is preloaded (`ts-node -r`), as the connection reads them as soon as it is imported.
 */
import { config } from "dotenv";

config({ path: [".env", "../../.env"], quiet: true });

// The example file only names these two after MySQL
process.env.DATABASE_HOST ??= process.env.MYSQL_HOST;
process.env.DATABASE_PORT ??= process.env.MYSQL_PORT;
