import { readFileSync } from "fs";
import { SequelizeOptions } from "sequelize-typescript";

/**
 * TLS options of the MySQL connection.
 *
 * With `MYSQL_SSL_CA` (path to the CA certificate), the connection uses TLS and the
 * server certificate must be signed by that CA and name the host (MYSQL_HOST).
 * mysql2 only checks the host name with `verifyIdentity`, and skips it for an IP address.
 * MySQL 9 authenticates with caching_sha2_password, whose full authentication
 * needs a secure channel: without TLS the connection is refused after a restart
 * of the server (mysql2 will not fetch the server's RSA key over plain TCP).
 *
 * @param caPath - The path to the CA certificate, none to connect without TLS.
 */
export function getSslOptions(caPath = process.env.MYSQL_SSL_CA) {
  if (!caPath) return undefined;

  return {
    ssl: { ca: readFileSync(caPath, "utf8"), rejectUnauthorized: true, verifyIdentity: true },
  };
}

export const getConnectionOptions = (): SequelizeOptions => ({
  dialect: "mysql",
  host: process.env.MYSQL_HOST || process.env.DATABASE_HOST || "localhost",
  port: Number(process.env.MYSQL_PORT || process.env.DATABASE_PORT || 3306),
  username: process.env.DATABASE_USERNAME || "NestjsApp",
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME || "PC_Builder",
  dialectOptions: getSslOptions(),
  models: [__dirname + "/**/*.entity{.ts,.js}"],
  define: {
    freezeTableName: true,
    underscored: true,
  },
});
