import { Sequelize } from "sequelize-typescript";

import { createMigrator } from "./migrator";

/**
 * The server of the tests which need a real MySQL, such as
 * `mysql://root:password@127.0.0.1:3306`. They are skipped without it.
 */
const url = process.env.TEST_MYSQL_URL;

export const describeOnMySQL = url ? describe : describe.skip;

/**
 * Create a database of its own for a test file, with every migration applied, and connect the
 * models to it. Call it before the models are imported: they read the settings at once.
 */
export async function openTestDatabase() {
  const name = `backend_test_${process.pid}`;
  const { hostname, port, username, password } = new URL(url!);
  // A server just started wants its key used once without TLS. It then remembers the password,
  // so the connection of the models, which must not accept a key this way, is let in.
  const dialectOptions = { allowPublicKeyRetrieval: true };
  const server = new Sequelize(url!, { logging: false, dialectOptions });
  await server.query(`CREATE DATABASE \`${name}\``);

  Object.assign(process.env, {
    ...{ DATABASE_HOST: hostname, DATABASE_PORT: port || "3306", DATABASE_NAME: name },
    ...{ DATABASE_USERNAME: username, DATABASE_PASSWORD: decodeURIComponent(password) },
  });
  delete process.env.MYSQL_HOST;
  delete process.env.MYSQL_PORT;
  delete process.env.MYSQL_SSL_CA;

  const connection: Sequelize = require("./Connection").Connection;
  (connection as any).options.logging = false;
  await createMigrator(connection).up();

  const close = async () => {
    await connection.close();
    await server.query(`DROP DATABASE IF EXISTS \`${name}\``);
    await server.close();
  };
  return { connection, close };
}
