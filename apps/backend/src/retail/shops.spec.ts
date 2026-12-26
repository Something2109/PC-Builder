import { NotFoundException } from "@nestjs/common";
import { normalizeDomain } from "@pc-builder/shared/part/mapper/utils";
import { shopName, SHOPS } from "@pc-builder/shared/retailer/shops";

import PartInformation from "@/models/parts/PartInformation.entity";
import RetailPrice from "@/models/sellers/RetailPrice.entity";
import RetailProduct from "@/models/sellers/SellerProduct.entity";

import { RetailService } from "./retail.service";

const DATE = new Date("2026-12-26T10:00:00.000Z");
const COUNTS = [
  { retailer: "hacom", part: "cpu", total: 24, updatedAt: new Date("2026-12-20T10:00:00.000Z") },
  { retailer: "hacom", part: "mainboard", total: 31, updatedAt: DATE },
  { retailer: "from-a-file", part: "cpu", total: 5, updatedAt: DATE },
];

const row = (price: number, lowest: number, shops: number) => ({
  ...{ id: "a", name: "B650M", slug: "b650m", part: "mainboard", title: "Main B650M" },
  ...{ price, lowest, shops, link: "https://hacom.vn/a", updatedAt: DATE },
});

describe("the shops", () => {
  const query = jest.fn();
  let rows: object[];
  let service: RetailService;

  const partsCall = () => query.mock.calls.find(([sql]) => sql.startsWith("WITH"))!;

  beforeEach(() => {
    rows = [];
    query.mockReset();
    query.mockImplementation(async (sql: string) => (sql.startsWith("WITH") ? rows : COUNTS));
    service = new RetailService(
      { sequelize: { query } } as unknown as typeof RetailProduct,
      {} as typeof PartInformation,
      {} as typeof RetailPrice
    );
  });

  it("have the id which the links of their products give", () => {
    for (const { id, website } of SHOPS) {
      expect(normalizeDomain(new URL(website).hostname)).toBe(id);
    }
    expect(shopName("hacom")).toBe("Hacom");
    expect(shopName("from-a-file")).toBe("from-a-file");
  });

  it("are all listed, also the ones with nothing in stock", async () => {
    const shops = await service.shops();

    expect(shops.map(({ id }) => id)).toEqual(SHOPS.map(({ id }) => id));
    expect(shops.find(({ id }) => id === "hacom")).toEqual({
      id: "hacom",
      updatedAt: DATE.toISOString(),
      kinds: [
        { part: "mainboard", total: 31 },
        { part: "cpu", total: 24 },
      ],
    });
    expect(shops.find(({ id }) => id === "gearvn")).toEqual({
      ...{ id: "gearvn", updatedAt: null, kinds: [] },
    });
  });

  it("tell which of their prices are the lowest, an equal one included", async () => {
    rows = [row(100, 100, 2), row(120, 100, 3), row(90, 90, 1)];
    const { data, total } = await service.shopParts("hacom", {});

    expect(data.map(({ shops, cheapest }) => [shops, cheapest])).toEqual([
      [2, true],
      [3, false],
      [1, true],
    ]);
    expect(data[0]).toMatchObject({
      part: { id: "a", name: "B650M", slug: "b650m", part: "mainboard" },
      ...{ name: "Main B650M", updatedAt: DATE.toISOString() },
    });
    expect(total).toBe(55);
  });

  it("give one kind and one page of their parts, only with sure prices in stock", async () => {
    const page = await service.shopParts("hacom", { page: "3", limit: "10" }, "cpu" as never);
    expect(page).toMatchObject({ total: 24, page: 3, limit: 10, totalPages: 3 });

    const [sql, { replacements }] = partsCall();
    expect(replacements).toEqual({ shop: "hacom", part: "cpu", limit: 10, offset: 20 });
    expect(sql).toContain("`availability` = 1");
    expect(sql).toContain("INTERVAL 14 DAY");
    expect(sql).toContain("`status` IN ('matched', 'approved')");
  });

  it("limit the size of a page, and do not know the other retailers", async () => {
    expect((await service.shopParts("hacom", { limit: "9999" })).limit).toBe(100);
    await expect(service.shopParts("from-a-file", {})).rejects.toThrow(NotFoundException);
  });
});
