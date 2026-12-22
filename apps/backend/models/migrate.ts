import { Connection } from "./Connection";
import { createMigrator } from "./migrator";

/**
 * Run the database migrations from the command line:
 * `npm run migrate` (apply the pending ones), `npm run migrate -- status`, `npm run migrate -- down`.
 */
import "dotenv/config";

async function main(command = "up") {
  const migrator = createMigrator(Connection, console);

  switch (command) {
    case "up":
      await migrator.up();
      break;
    case "down":
      await migrator.down();
      break;
    case "status": {
      const executed = await migrator.executed();
      const pending = await migrator.pending();
      console.info(
        "Executed:",
        executed.map((m) => m.name)
      );
      console.info(
        "Pending:",
        pending.map((m) => m.name)
      );
      break;
    }
    default:
      throw new Error(`Unknown command "${command}": use up, down or status.`);
  }
}

main(process.argv[2])
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => Connection.close());
