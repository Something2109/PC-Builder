import type PartInformationModel from "./PartInformation.entity";

// The model imports Connection, which checks env vars on load (no database is contacted).
process.env.DATABASE_NAME ??= "test";
process.env.DATABASE_HOST ??= "localhost";
process.env.DATABASE_PORT ??= "3306";
process.env.DATABASE_USERNAME ??= "test";
process.env.DATABASE_PASSWORD ??= "test";

describe("the slug hook of a part", () => {
  let PartInformation: typeof PartInformationModel;

  beforeAll(() => {
    PartInformation = require("./PartInformation.entity").default;
  });

  afterEach(() => jest.restoreAllMocks());

  it("has the new slug written when only the name was to be saved", async () => {
    jest.spyOn(PartInformation, "unscoped").mockReturnValue({ findOne: async () => null } as never);
    const part = {
      id: "1",
      name: "Intel Core i5-12400F",
      slug: "old",
      isNewRecord: false,
      changed: (key: string) => key === "name",
    } as unknown as PartInformationModel;
    const fields = ["name"];

    await PartInformation.generateSlugHook(part, { fields });

    expect(part.slug).toBe("intel-core-i5-12400f");
    expect(fields).toContain("slug");
  });
});
