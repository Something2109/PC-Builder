 
import { Infos, Products } from "@pc-builder/shared/part";
import { Schemas, Labels } from "@pc-builder/shared/part/info";
import * as Mapping from "@pc-builder/shared/part/mapping";

process.env.DATABASE_NAME ??= "test";
process.env.DATABASE_HOST ??= "localhost";
process.env.DATABASE_PORT ??= "3306";
process.env.DATABASE_USERNAME ??= "test";
process.env.DATABASE_PASSWORD ??= "test";

/**
 * The attributes of a part information are declared in three places:
 * the shared zod schema (packages/shared/part/info), the Sequelize entity (models/parts/info)
 * and the product mapping (packages/shared/part/mapping). TypeScript checks the entity
 * declares every schema attribute, but not that it is a real column, nor extra columns.
 * This test keeps the three in sync at runtime.
 */
describe("Part information schema consistency", () => {
  let PartInformation: any;

  beforeAll(() => {
    require("@/models/Connection");
    PartInformation = require("@/models/parts").PartInformation;
  });

  /** The columns of an information table, without the part id and the timestamps. */
  const columns = (info: Infos) =>
    Object.keys(PartInformation.associations[info].target.getAttributes())
      .filter((name) => !["id", "createdAt", "updatedAt"].includes(name))
      .sort();

  const schemaKeys = (info: Infos) => Object.keys((Schemas as any)[info].Info.shape).sort();

  it.each(Object.values(Infos))("%s: the entity columns match the shared schema", (info) => {
    expect(columns(info)).toEqual(schemaKeys(info));
  });

  it.each(Object.values(Infos))("%s: every attribute has a label", (info) => {
    expect(Object.keys((Labels as any)[info]).sort()).toEqual(schemaKeys(info));
  });

  it.each(Object.values(Infos))("%s: is associated with the part model", (info) => {
    expect(PartInformation.associations[info]).toBeDefined();
  });

  it.each(Object.values(Products))(
    "%s: the product mapping uses existing attributes",
    (product) => {
      for (const [attribute, [info, key]] of Object.entries(Mapping.ProductToInfo[product])) {
        expect({
          attribute,
          info,
          key,
          exists: schemaKeys(info as Infos).includes(key as string),
        }).toEqual({
          attribute,
          info,
          key,
          exists: true,
        });
        expect((Mapping.Info as any)[product]).toContain(info);
      }
    }
  );
});
