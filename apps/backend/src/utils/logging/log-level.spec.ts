import { getLogLevels } from "./log-level";

describe("getLogLevels", () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
  });

  const levelsFor = (nodeEnv: string, logLevel?: string) => {
    process.env.NODE_ENV = nodeEnv;
    if (logLevel === undefined) delete process.env.LOG_LEVEL;
    else process.env.LOG_LEVEL = logLevel;
    return getLogLevels();
  };

  it("defaults to log in production and debug elsewhere", () => {
    expect(levelsFor("production")).toEqual(["fatal", "error", "warn", "log"]);
    expect(levelsFor("development")).toEqual(["fatal", "error", "warn", "log", "debug"]);
  });

  it("enables the named level and every more severe one", () => {
    expect(levelsFor("production", "warn")).toEqual(["fatal", "error", "warn"]);
    expect(levelsFor("production", "verbose")).toContain("verbose");
  });

  it("accepts any case and surrounding spaces", () => {
    expect(levelsFor("production", "  ERROR ")).toEqual(["fatal", "error"]);
  });

  it("falls back to the default on an unknown level", () => {
    expect(levelsFor("production", "loud")).toEqual(["fatal", "error", "warn", "log"]);
  });
});
