import { EnvSchema } from "./env";

describe("EnvSchema", () => {
  it("needs the secret of the tokens", () => {
    expect(EnvSchema.safeParse({}).success).toBe(false);
    expect(EnvSchema.safeParse({ JWT_SECRET: "" }).success).toBe(false);
  });

  it("has a default for the others, also when they are empty", () => {
    const defaults = {
      JWT_SECRET: "s",
      PORT: 3000,
      FRONTEND_URL: "http://localhost:3000",
      CRAWLER_SERVICE_URL: "http://crawler:5001",
      DB_MIGRATE: true,
    };
    expect(EnvSchema.parse({ JWT_SECRET: "s" })).toEqual(defaults);
    expect(
      EnvSchema.parse({
        JWT_SECRET: "s",
        PORT: "",
        FRONTEND_URL: "",
        CRAWLER_SERVICE_URL: "",
        CRAWLER_INGEST_TOKEN: "",
        DB_MIGRATE: "",
      })
    ).toEqual(defaults);
  });

  it("reads the port as a number, and refuses one which is not", () => {
    expect(EnvSchema.parse({ JWT_SECRET: "s", PORT: "5055" }).PORT).toBe(5055);
    expect(EnvSchema.safeParse({ JWT_SECRET: "s", PORT: "abc" }).success).toBe(false);
  });

  it("only skips the migrations for the word false", () => {
    const migrates = (DB_MIGRATE: string) => EnvSchema.parse({ JWT_SECRET: "s", DB_MIGRATE });
    expect(migrates("false").DB_MIGRATE).toBe(false);
    expect(migrates("true").DB_MIGRATE).toBe(true);
    expect(migrates("0").DB_MIGRATE).toBe(true);
  });
});
