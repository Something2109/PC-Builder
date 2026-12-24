import { Products, generateSlug, generateUniqueSlug } from "@pc-builder/shared/part";
import { Sequelize } from "sequelize";

// The models need a connection configuration, but no database: every query is answered here.
process.env.DATABASE_NAME ??= "test";
process.env.DATABASE_HOST ??= "localhost";
process.env.DATABASE_PORT ??= "3306";
process.env.DATABASE_USERNAME ??= "test";
process.env.DATABASE_PASSWORD ??= "test";

describe("generateSlug", () => {
  it.each([
    ["Intel® Core™ i5-12400F Processor", "intel-core-i5-12400f"],
    ["AMD Ryzen 5 PRO 8645HS", "amd-ryzen-5-pro-8645hs"],
    ["AMD Ryzen 7 5800 (OEM Only)", "amd-ryzen-7-5800-oem-only"],
    ["RX-421BD", "rx-421bd"],
    ["GeForce RTX 3080 (12GB)", "geforce-rtx-3080-12gb"],
    ["GA-7VTXH+ (rev. 1.0)", "ga-7vtxh-plus-rev-1-0"],
    ["Pentium 4 Processor 2.80 GHz, 512K Cache", "pentium-4-2-80-ghz-512k-cache"],
    ["Processor", "processor"],
    ["", ""],
  ])("%s", (name, slug) => {
    expect(generateSlug(name)).toBe(slug);
  });
});

describe("generateUniqueSlug", () => {
  const unique = (name: string, code_name: string | null, ...taken: string[]) =>
    generateUniqueSlug({ name, code_name }, async (slug) => taken.includes(slug));

  it("keeps the slug of the name when it is free", async () => {
    expect(await unique("Core i5-3230M", "i5-3230M (BGA1023)")).toBe("core-i5-3230m");
  });

  it("adds what the code name tells, then a number", async () => {
    const taken = ["core-i5-3230m", "core-i5-3230m-bga1023"];
    expect(await unique("Core i5-3230M", "i5-3230M (BGA1023)", taken[0])).toBe(taken[1]);
    expect(await unique("Core i5-3230M", "i5-3230M (BGA1023)", ...taken)).toBe(`${taken[1]}-2`);
    expect(await unique("Core i5-3230M", null, taken[0])).toBe("core-i5-3230m-2");
  });

  it("adds the brand when the code name tells nothing more", async () => {
    const slug = await generateUniqueSlug(
      { name: "Radeon RX 6800 16G", code_name: "Radeon RX 6800 16G", brand: "MSI" },
      async (slug) => slug === "radeon-rx-6800-16g"
    );
    expect(slug).toBe("radeon-rx-6800-16g-msi");
  });

  it("fits in the column", async () => {
    const name = "a".repeat(300);
    const slug = await unique(name, "code", "a".repeat(255));
    expect(slug).toHaveLength(255);
    expect(slug.endsWith("-code")).toBe(true);
  });
});

describe("slug of a saved part", () => {
  const originalQuery = Sequelize.prototype.query;
  let PartInformation: any;
  let taken: string[] = [];
  let lookups = 0;

  beforeAll(() => {
    (Sequelize.prototype as any).query = async function (
      sql: string | { query: string },
      options?: { instance?: unknown }
    ) {
      const text = typeof sql === "string" ? sql : sql.query;
      if (/^SELECT/.test(text)) {
        lookups++;
        const slug = text.match(/`slug` = '([^']*)'/)?.[1];
        return slug && taken.includes(slug) ? PartInformation.build({ name: "Other" }) : null;
      }
      return [options?.instance, 1];
    };
    require("@/models/Connection");
    PartInformation = require("@/models/parts").PartInformation;
  });

  afterAll(() => {
    Sequelize.prototype.query = originalQuery;
  });

  beforeEach(() => {
    taken = [];
    lookups = 0;
  });

  it("is told apart from the part with the same name", async () => {
    taken = ["b760m-gaming-plus-wifi-ddr4"];
    const part = PartInformation.build({
      part: Products.MAIN,
      name: "B760M GAMING PLUS WIFI DDR4",
      code_name: "GIGABYTE B760M GAMING PLUS WIFI DDR4",
    });
    await part.save();
    expect(part.slug).toBe("b760m-gaming-plus-wifi-ddr4-gigabyte");
  });

  it("keeps the brand and the series given to a new part", () => {
    const part = PartInformation.build({ name: "New", brand: "MSI", series: "MAG" });
    expect([part.brand, part.series]).toEqual(["MSI", "MAG"]);
    expect(PartInformation.build({ name: "New" }).brand).toBeNull();
  });

  it("is not taken from the input", async () => {
    const part = PartInformation.build({
      part: Products.CPU,
      name: "New",
      code_name: "new",
      slug: "chosen",
    });
    await part.save();
    expect(part.slug).toBe("new");
  });

  it("stays the same until the name changes", async () => {
    const part = PartInformation.build(
      {
        id: "6f1c2c1e-6d0a-4c4b-9a7e-0d7b1c2f3a4b",
        part: Products.CPU,
        name: "Old",
        slug: "old-link",
      },
      { isNewRecord: false, raw: true }
    );
    part.set({ image_url: "/image.png" });
    await part.save();
    expect(part.slug).toBe("old-link");
    expect(lookups).toBe(0);

    part.set({ name: "New Name" });
    await part.save();
    expect(part.slug).toBe("new-name");
  });
});
