import { ConflictException, NotFoundException } from "@nestjs/common";
import {
  CreateSavedBuildSchema,
  MAX_BUILD_PARTS,
  MAX_SAVED_BUILDS,
  SampleUse,
  UpdateSavedBuildSchema,
} from "@pc-builder/shared/build/saved";
import { Products } from "@pc-builder/shared/part";
import { Op } from "sequelize";
import { BuildService } from "src/build/build.service";

import SavedBuildModel from "@/models/user/SavedBuild.entity";

import { SavedBuildService } from "./saved-build.service";

const CPU = "0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a01";
const RAM = "0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a02";
const parts = { [Products.CPU]: CPU, [Products.RAM]: [RAM, RAM] };

type Row = {
  id: string;
  userId: string;
  name: string;
  parts: object;
  shareId: string | null;
  sample?: SampleUse | null;
};

/** A table in memory with the few queries the service uses. */
function fakeModel(rows: Row[]) {
  const match = (where: Partial<Row>) =>
    rows.filter((row) =>
      Object.entries(where).every(([k, v]) => {
        const value = row[k as keyof Row];
        // The only other test the service does: "not null".
        return v && typeof v === "object" && Op.ne in v ? value != null : value === v;
      })
    );
  const instance = (row: Row) => ({
    ...row,
    updatedAt: new Date(0),
    update: async (values: Partial<Row>) => instance(Object.assign(row, values)),
  });

  return {
    findAll: async ({ where }: { where: Partial<Row> }) => match(where).map(instance),
    findOne: async ({ where }: { where: Partial<Row> }) => match(where).map(instance)[0] ?? null,
    count: async ({ where }: { where: Partial<Row> }) => match(where).length,
    create: async (values: Omit<Row, "id" | "shareId">) => {
      const row = { id: `new-${rows.length}`, shareId: null, ...values };
      rows.push(row);
      return instance(row);
    },
    update: async (values: Partial<Row>, { where }: { where: Partial<Row> }) => {
      const found = match(where);
      found.forEach((row) => Object.assign(row, values));
      return [found.length];
    },
    destroy: async ({ where }: { where: Partial<Row> }) => {
      const found = match(where);
      found.forEach((row) => rows.splice(rows.indexOf(row), 1));
      return found.length;
    },
  };
}

describe("SavedBuildService", () => {
  let rows: Row[];
  let service: SavedBuildService;
  const getPartDetails = jest.fn();

  beforeEach(() => {
    rows = [{ id: "a", userId: "owner", name: "Gaming", parts, shareId: null }];
    getPartDetails.mockResolvedValue({ cpu: { id: CPU }, ram: [{ id: RAM }, { id: RAM }] });
    service = new SavedBuildService(
      fakeModel(rows) as unknown as typeof SavedBuildModel,
      { getPartDetails } as unknown as BuildService
    );
  });

  it("counts every part, and reports the ones gone from the catalog", async () => {
    expect(await service.get("owner", "a")).toMatchObject({ partCount: 3, missing: 0 });

    getPartDetails.mockResolvedValue({ cpu: { id: CPU } });
    expect(await service.get("owner", "a")).toMatchObject({ partCount: 3, missing: 2 });
  });

  it("does not find the build of somebody else", async () => {
    expect(await service.list("other")).toEqual([]);
    for (const action of [
      () => service.get("other", "a"),
      () => service.update("other", "a", { name: "Mine" }),
      () => service.delete("other", "a"),
      () => service.share("other", "a"),
      () => service.unshare("other", "a"),
      () => service.publish("other", "a", SampleUse.GAMING),
      () => service.unpublish("other", "a"),
    ])
      await expect(action()).rejects.toThrow(NotFoundException);

    expect(rows).toEqual([{ id: "a", userId: "owner", name: "Gaming", parts, shareId: null }]);
  });

  it("shows a shared build without its owner or its id", async () => {
    const { shareId } = await service.share("owner", "a");
    expect(shareId).toMatch(/^[\w-]{22}$/);

    const shared = await service.getShared(shareId!);
    expect(Object.keys(shared).sort()).toEqual(["details", "missing", "name", "updatedAt"]);
  });

  it("keeps the link when shared again, and gives a new one after it was made private", async () => {
    const first = await service.share("owner", "a");
    expect((await service.share("owner", "a")).shareId).toBe(first.shareId);

    expect((await service.unshare("owner", "a")).shareId).toBeNull();
    await expect(service.getShared(first.shareId!)).rejects.toThrow(NotFoundException);
    expect((await service.share("owner", "a")).shareId).not.toBe(first.shareId);
  });

  it("shows the samples to everybody, without the owner", async () => {
    await service.share("owner", "a");
    expect(await service.listSamples()).toEqual([]);

    const { shareId } = await service.publish("owner", "a", SampleUse.GAMING);
    expect(await service.listSamples()).toEqual([
      {
        ...{ name: "Gaming", use: "gaming", shareId, partIds: [CPU, RAM, RAM] },
        updatedAt: new Date(0).toISOString(),
      },
    ]);

    // Its link was given before, so it stays.
    expect(await service.unpublish("owner", "a")).toMatchObject({ sample: null, shareId });
    expect(await service.listSamples()).toEqual([]);
  });

  it("takes a build made private out of the samples", async () => {
    await service.publish("owner", "a", SampleUse.OFFICE);
    expect(await service.unshare("owner", "a")).toMatchObject({ sample: null, shareId: null });

    await service.share("owner", "a");
    expect(await service.listSamples()).toEqual([]);
  });

  it("limits the builds of an account", async () => {
    for (let i = rows.length; i < MAX_SAVED_BUILDS; i++)
      await service.create("owner", { name: "x", parts });

    await expect(service.create("owner", { name: "x", parts })).rejects.toThrow(ConflictException);
    await expect(service.create("other", { name: "x", parts })).resolves.toBeDefined();
  });
});

describe("The saved build schemas", () => {
  const valid = (list: unknown) =>
    CreateSavedBuildSchema.safeParse({ name: "x", parts: list }).success;

  it("only accepts known products with part ids", () => {
    expect(valid(parts)).toBe(true);
    expect(valid({ [Products.CPU]: "not-an-id" })).toBe(false);
    expect(valid({ [Products.CPU]: [CPU] })).toBe(false);
    expect(valid({ ...parts, other: CPU })).toBe(false);
  });

  it("refuses an empty build and too many parts", () => {
    expect(valid({})).toBe(false);
    expect(valid({ [Products.RAM]: [] })).toBe(false);
    expect(valid({ [Products.RAM]: Array(MAX_BUILD_PARTS).fill(RAM) })).toBe(true);
    expect(valid({ [Products.RAM]: Array(MAX_BUILD_PARTS + 1).fill(RAM) })).toBe(false);
  });

  it("needs a name, but not to update the parts", () => {
    expect(CreateSavedBuildSchema.safeParse({ name: "  ", parts }).success).toBe(false);
    expect(UpdateSavedBuildSchema.parse({ parts })).toEqual({ parts });
  });
});
