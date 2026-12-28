import { Products } from "@pc-builder/shared/part";

import { describeOnMySQL, openTestDatabase } from "@/models/testing";

describeOnMySQL("The brand and the series of a part", () => {
  let close: () => Promise<void>;
  let service: import("./SequelizeCRUD.service").SequelizeCRUDService;
  let id: string;

  beforeAll(async () => {
    const database = await openTestDatabase();
    close = database.close;
    const { SequelizeCRUDService } = require("./SequelizeCRUD.service");
    service = new SequelizeCRUDService(database.connection, {
      downloadAndOptimize: async () => null,
    });
  }, 60_000);

  afterAll(() => close());

  let count = 0;
  beforeEach(async () => {
    const name = `CPU ${++count}`;
    const part = { part: Products.CPU, name, code_name: name, brand: "Intel", series: "Core i9" };
    id = (await service.create(part)).id;
  });

  const save = async (data: object) => {
    await service.set(id, data as never);
    const saved = await service.get(id);
    return [saved!.brand, saved!.series];
  };

  it("are saved by their names", async () => {
    expect(await save({ name: "Other name" })).toEqual(["Intel", "Core i9"]);
    expect(await save({ brand: "AMD", series: "Ryzen 9" })).toEqual(["AMD", "Ryzen 9"]);
  });

  it("do not keep the series of the old brand with a new one", async () => {
    // The form sends an empty text, and another caller can send only the brand
    expect(await save({ brand: "AMD", series: "" })).toEqual(["AMD", null]);
    expect(await save({ brand: "Intel", series: "Core i9" })).toEqual(["Intel", "Core i9"]);
    expect(await save({ brand: "AMD" })).toEqual(["AMD", null]);
  });

  it("keep the series when the same brand is saved again", async () => {
    expect(await save({ brand: "Intel" })).toEqual(["Intel", "Core i9"]);
  });

  it("can be emptied", async () => {
    expect(await save({ brand: "Intel", series: "" })).toEqual(["Intel", null]);
    expect(await save({ series: "Core i9" })).toEqual(["Intel", "Core i9"]);
    // A series is of a brand: it goes with it
    expect(await save({ brand: null })).toEqual([null, null]);
  });

  it("are saved when only they are filled by an import", async () => {
    const { fillPart } = require("./fill");
    const name = "CPU without a brand";
    id = (await service.create({ part: Products.CPU, name, code_name: name })).id;

    const result = await fillPart(id, { brand: "Intel", series: "Core i9" }, [], true);

    expect(result.filled).toEqual(["brand", "series"]);
    const saved = await service.get(id);
    expect([saved!.brand, saved!.series]).toEqual(["Intel", "Core i9"]);
  });

  it("are emptied with the link, the image and the date", async () => {
    const values = { url: "https://x.example/a", image_url: "/a.png", launch_date: new Date(0) };
    await service.set(id, values as never);
    await service.set(id, { url: null, image_url: null, launch_date: null } as never);
    expect(await service.get(id)).toMatchObject({ url: null, image_url: null, launch_date: null });
  });
});
