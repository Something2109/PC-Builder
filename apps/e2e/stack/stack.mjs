// Starts and stops the system under test: `node stack.mjs up | down | logs`.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));

// Its own project name, so `down` only ever deletes the data of the tests.
const compose = [
  "compose",
  ...["--project-name", "pcb-e2e", "--profile", "production"],
  ...["--file", "compose.yaml", "--file", "apps/e2e/stack/compose.yaml"],
];

// Nothing outside of this machine reaches the stack, so one value protects it all.
const throwaway = "e2e";

// These win over the .env file: no real secret gets into the tests.
const env = {
  ...process.env,
  E2E_PORT: process.env.E2E_PORT || "3100",
  DATABASE_ROOT_PASSWORD: throwaway,
  DATABASE_PASSWORD: throwaway,
  DATABASE_NAME: "e2e",
  DATABASE_USERNAME: "e2e",
  JWT_SECRET: throwaway,
  CSRF_SECRET: throwaway,
  CRAWLER_INGEST_TOKEN: throwaway,
  MCP_AUTH_TOKEN: throwaway,
};

const docker = (args, input) =>
  execFileSync("docker", [...compose, ...args], {
    cwd: root,
    env,
    input,
    stdio: [input ? "pipe" : "inherit", "inherit", "inherit"],
  });

const commands = {
  up() {
    // nginx pulls in the frontend, the backend and the databases. The tests do not use the
    // other two, but an image that builds and cannot start has to fail here.
    const services = ["nginx-prod", "crawler-prod", "mcp-server-prod"];
    docker(["up", "--build", "--detach", "--wait", ...services]);
    // The backend created the tables when it started.
    docker(
      [
        "exec",
        "-T",
        "mysql",
        "sh",
        "-c",
        'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u"$MYSQL_USER" "$MYSQL_DATABASE"',
      ],
      readFileSync(new URL("seed.sql", import.meta.url))
    );
    console.log(`Ready on http://localhost:${env.E2E_PORT}`);
  },
  down: () => docker(["down", "--volumes"]),
  logs: () => docker(["logs", "--no-color", "--tail", "300"]),
};

const command = commands[process.argv[2]];
if (!command) {
  console.error(`Usage: node stack.mjs ${Object.keys(commands).join(" | ")}`);
  process.exit(1);
}

try {
  command();
} catch (error) {
  // docker already printed what went wrong.
  process.exit(error.status || 1);
}
