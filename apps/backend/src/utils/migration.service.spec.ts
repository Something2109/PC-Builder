import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Sequelize } from "sequelize-typescript";

import { createMigrator } from "@/models/migrator";

import { Env } from "../config/env";
import { MigrationService } from "./migration.service";

jest.mock("@/models/migrator", () => ({
  createMigrator: jest.fn(),
}));

const mockedCreateMigrator = jest.mocked(createMigrator);

describe("MigrationService", () => {
  const sequelize = {} as Sequelize;
  const config = { get: jest.fn() };
  let service: MigrationService;
  let logSpy: jest.SpyInstance;
  let warnSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.resetAllMocks();
    logSpy = jest.spyOn(Logger.prototype, "log").mockImplementation();
    warnSpy = jest.spyOn(Logger.prototype, "warn").mockImplementation();
    errorSpy = jest.spyOn(Logger.prototype, "error").mockImplementation();
    service = new MigrationService(sequelize, config as unknown as ConfigService<Env, true>);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("skips migrations when DB_MIGRATE is false", async () => {
    config.get.mockReturnValue(false);

    await service.onModuleInit();

    expect(config.get).toHaveBeenCalledWith("DB_MIGRATE", { infer: true });
    expect(mockedCreateMigrator).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith("Skipping the database migrations (DB_MIGRATE=false).");
  });

  it("runs pending migrations, forwards logger calls, and logs applied migration names", async () => {
    config.get.mockReturnValue(true);
    const up = jest.fn().mockResolvedValue([{ name: "0001-baseline" }, { name: "0002-indexes" }]);
    mockedCreateMigrator.mockReturnValue({ up } as unknown as ReturnType<typeof createMigrator>);

    await service.onModuleInit();

    expect(mockedCreateMigrator).toHaveBeenCalledWith(
      sequelize,
      expect.objectContaining({
        info: expect.any(Function),
        warn: expect.any(Function),
        error: expect.any(Function),
      })
    );
    expect(up).toHaveBeenCalledTimes(1);
    expect(logSpy).toHaveBeenCalledWith("Applied 2 migration(s): 0001-baseline, 0002-indexes");

    const passedLogger = mockedCreateMigrator.mock.calls[0][1]!;
    passedLogger.info("info msg");
    passedLogger.warn("warn msg");
    passedLogger.error("error msg");
    expect(logSpy).toHaveBeenCalledWith("info msg");
    expect(warnSpy).toHaveBeenCalledWith("warn msg");
    expect(errorSpy).toHaveBeenCalledWith("error msg");
  });

  it("logs that the database is up to date when no migrations are pending", async () => {
    config.get.mockReturnValue(true);
    mockedCreateMigrator.mockReturnValue({
      up: jest.fn().mockResolvedValue([]),
    } as unknown as ReturnType<typeof createMigrator>);

    await service.onModuleInit();

    expect(logSpy).toHaveBeenCalledWith("The database is up to date.");
  });
});
