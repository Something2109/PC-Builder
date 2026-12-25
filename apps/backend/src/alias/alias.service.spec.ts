import { ModuleRef } from "@nestjs/core";
import { UpdateAliasSchema } from "@pc-builder/shared/part";

import AliasEntry from "@/models/alias/AliasEntry.entity";
import AliasLearnerLog from "@/models/alias/AliasLearnerLog.entity";

import { AliasService } from "./alias.service";
import { DbAliasLearner } from "./db-alias-learner.service";
import { DbAliasRegistry } from "./db-alias-registry.service";

describe("AliasService", () => {
  const key = { product: "cpu", info: "cpu_spec", attribute: "socket", alias: "socket type" };
  const row = <T extends object>(values: T) => {
    const data = { ...values };
    const instance = Object.assign(Object.create(null) as object, data, {
      toJSON: () => ({ ...data }),
      update: jest.fn(async (changes: object): Promise<object> => {
        Object.assign(data, changes);
        return Object.assign(instance, changes);
      }),
      destroy: jest.fn(),
    });
    return instance;
  };

  const aliasModel = {
    findOne: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(async (values: object) => row(values)),
    upsert: jest.fn(),
    destroy: jest.fn(),
    findOrCreate: jest.fn(),
  };
  const logModel = { findByPk: jest.fn() };
  let registry: DbAliasRegistry;
  let service: AliasService;

  beforeEach(() => {
    jest.clearAllMocks();
    aliasModel.findOne.mockResolvedValue(null);
    const model = aliasModel as unknown as typeof AliasEntry;
    registry = new DbAliasRegistry(model, {} as ModuleRef);
    service = new AliasService(
      model,
      logModel as unknown as typeof AliasLearnerLog,
      registry,
      {} as DbAliasLearner
    );
  });

  const create = (values = key) =>
    service.create({ ...values, source: "manual", frequency: 1, confidence: 1 });

  it("adds an alias to the registry without saving it again as learned", async () => {
    const { alias } = await create();

    expect(registry.getAttributeAliases("cpu", "cpu_spec", "socket")).toEqual([alias]);
    expect(aliasModel.upsert).not.toHaveBeenCalled();
  });

  it("moves an updated alias in the registry", async () => {
    const entry = await create();
    aliasModel.findByPk.mockResolvedValue(entry);

    const updated = await service.update(1, UpdateAliasSchema.parse({ attribute: "tdp" }));

    expect(updated).toMatchObject({ product: "cpu", info: "cpu_spec", attribute: "tdp" });
    expect(registry.getAttributeAliases("cpu", "cpu_spec", "socket")).toEqual([]);
    expect(registry.getAttributeAliases("cpu", "cpu_spec", "tdp")).toEqual([entry.alias]);
  });

  it("puts the approved and rejected keys of every part in the basic aliases", async () => {
    const log = row({ product: "basic", info: "", attribute: "brand", raw_key: "Maker" });
    logModel.findByPk.mockResolvedValue(log);

    await service.approveLog(1);
    expect(registry.getBasicAliases("brand")).toHaveLength(1);
    expect(log.update).toHaveBeenLastCalledWith({ status: "approved" });

    await service.rejectLog(1);
    expect(registry.getBasicAliases("brand")).toHaveLength(0);
  });
});
