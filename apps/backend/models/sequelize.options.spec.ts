import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { formatMigrationLog } from "./migrator";
import { getConnectionOptions, getSslOptions } from "./sequelize.options";

describe("getSslOptions", () => {
  let dir: string;
  let caPath: string;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), "mysql-ca-"));
    caPath = join(dir, "ca.pem");
    writeFileSync(caPath, "-----BEGIN CERTIFICATE-----\ntest\n-----END CERTIFICATE-----\n");
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  afterEach(() => {
    delete process.env.MYSQL_SSL_CA;
  });

  it("connects without TLS when no CA is set", () => {
    expect(getSslOptions(undefined)).toBeUndefined();
    expect(getConnectionOptions().dialectOptions).toBeUndefined();
  });

  it("verifies the server certificate with the given CA", () => {
    expect(getSslOptions(caPath)).toEqual({
      ssl: {
        ca: expect.stringContaining("BEGIN CERTIFICATE"),
        rejectUnauthorized: true,
        verifyIdentity: true,
      },
    });
  });

  it("reads the CA path from MYSQL_SSL_CA", () => {
    process.env.MYSQL_SSL_CA = caPath;

    expect(getConnectionOptions().dialectOptions).toEqual({
      ssl: expect.objectContaining({ rejectUnauthorized: true }),
    });
  });

  it("fails at startup when the CA file is missing", () => {
    expect(() => getSslOptions(join(dir, "missing.pem"))).toThrow(/ENOENT/);
  });
});

describe("formatMigrationLog", () => {
  it("writes a migration record on one line", () => {
    expect(
      formatMigrationLog({ event: "migrated", name: "0001-baseline", durationSeconds: 1.015 })
    ).toBe("event=migrated name=0001-baseline durationSeconds=1.015");
  });

  it("serializes nested values", () => {
    expect(formatMigrationLog({ event: "reverting", meta: { a: 1 } })).toBe(
      'event=reverting meta={"a":1}'
    );
  });
});
