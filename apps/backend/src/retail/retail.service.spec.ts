import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Products } from "@pc-builder/shared/part";
import { MatchStatus, RetailOffersQuerySchema } from "@pc-builder/shared/retailer/Product";
import { Op } from "sequelize";

import PartInformation from "@/models/parts/PartInformation.entity";
import RetailPrice from "@/models/sellers/RetailPrice.entity";
import RetailProduct from "@/models/sellers/SellerProduct.entity";

import { CrawledProduct, RetailService } from "./retail.service";

const PARTS = ["i5-12400", "i5-12400F"].map((code) => ({
  id: code,
  part: "cpu",
  name: `Intel Core ${code} Processor`,
  code_name: code,
  slug: code.toLowerCase(),
  brandRelation: { name: "Intel" },
}));

const item = (name: string, link = "https://shop.example/a"): CrawledProduct => ({
  ...{ link, name, price: 1000, img: null, availability: true },
  retailer: "shop",
  product: Products.CPU,
});

describe("RetailService", () => {
  const transaction = {};
  const sequelize = { transaction: jest.fn() };
  const retail = { findAll: jest.fn(), findByPk: jest.fn(), bulkCreate: jest.fn(), sequelize };
  const prices = { findAll: jest.fn(), bulkCreate: jest.fn() };
  const parts = { findAll: jest.fn(), findByPk: jest.fn() };
  let service: RetailService;

  const saved = () => retail.bulkCreate.mock.calls[0][0];

  beforeEach(() => {
    jest.resetAllMocks();
    retail.findAll.mockResolvedValue([]);
    sequelize.transaction.mockImplementation((run) => run(transaction));
    parts.findAll.mockResolvedValue(PARTS);
    service = new RetailService(
      retail as unknown as typeof RetailProduct,
      { unscoped: () => parts } as unknown as typeof PartInformation,
      prices as unknown as typeof RetailPrice
    );
  });

  it("matches the crawled products, and reads the catalog once", async () => {
    await service.save([
      item("CPU Intel Core i5-12400F"),
      item("CPU Intel Core i5-12400 Combo", "https://shop.example/b"),
      item("Bàn phím", "https://shop.example/c"),
    ]);

    expect(saved()).toMatchObject([
      { status: MatchStatus.MATCHED, partId: "i5-12400F" },
      { status: MatchStatus.REVIEW, partId: null },
      { status: MatchStatus.UNMATCHED, partId: null },
    ]);
    expect(parts.findAll).toHaveBeenCalledTimes(1);
  });

  it.each([
    [MatchStatus.APPROVED, "i5-12400"],
    [MatchStatus.REJECTED, null],
  ])("keeps an answer: %s", async (status, partId) => {
    const { link } = item("");
    retail.findAll.mockResolvedValue([{ link, status, partId }]);

    await service.save([item("CPU Intel Core i5-12400F")]);

    expect(saved()).toMatchObject([{ price: 1000, status, partId }]);
  });

  it("imports a list, without touching the pictures", async () => {
    const {
      retailer: _,
      img: __,
      ...row
    } = item("CPU Intel Core i5-12400F", "https://www.shop.vn/a");

    await expect(service.import([row])).resolves.toMatchObject({ matched: 1, review: 0 });

    expect(saved()).toMatchObject([{ retailer: "shop", partId: "i5-12400F" }]);
    expect(retail.bulkCreate.mock.calls[0][1].updateOnDuplicate).not.toContain("img");
  });

  it("records the new products and the changes of price or stock, once each", async () => {
    const row = (link: string, values = {}) => ({
      ...{ link, price: 1000, availability: true, status: MatchStatus.UNMATCHED, partId: null },
      ...values,
    });
    retail.findAll.mockResolvedValue([
      row("same"),
      row("cheaper", { price: 1500 }),
      row("back", { availability: false }),
      // An answer of a person does not stop the prices.
      row("approved", { price: 900, status: MatchStatus.APPROVED, partId: "x" }),
    ]);

    await service.save(
      ["same", "cheaper", "back", "approved", "new", "new"].map((link) => item("Bàn phím", link))
    );

    const [changes, options] = prices.bulkCreate.mock.calls[0];
    expect(changes).toEqual(
      ["cheaper", "back", "approved", "new"].map((link) => ({
        ...{ link, price: 1000, availability: true },
        recordedAt: expect.any(Date),
      }))
    );
    // With the product, in one transaction.
    expect(options.transaction).toBe(transaction);
    expect(retail.bulkCreate.mock.calls[0][1].transaction).toBe(transaction);
  });

  it("moves the date of a price read again, even when it is the same", async () => {
    await service.save([item("Bàn phím")]);
    expect(retail.bulkCreate.mock.calls[0][1].updateOnDuplicate).toContain("updatedAt");
  });

  it("records nothing when no price changed", async () => {
    const { link } = item("");
    retail.findAll.mockResolvedValue([{ link, price: 1000, availability: true, status: "review" }]);

    await service.save([item("Bàn phím")]);

    expect(retail.bulkCreate).toHaveBeenCalled();
    expect(prices.bulkCreate).not.toHaveBeenCalled();
  });

  it("gives the history of the sure links only", async () => {
    await expect(service.history("a")).resolves.toEqual({ points: [], until: null });
    expect(prices.findAll).not.toHaveBeenCalled();

    const at = new Date("2024-09-19T00:00:00Z");
    retail.findAll.mockResolvedValue([{ link: "1", updatedAt: at }]);
    prices.findAll.mockResolvedValue([
      { link: "1", price: 1000, availability: true, recordedAt: at },
    ]);

    await expect(service.history("a")).resolves.toEqual({
      points: [{ date: "2024-09-19", price: 1000 }],
      until: "2024-09-19",
    });
    expect(retail.findAll.mock.lastCall[0].where).toEqual({
      partId: "a",
      status: [MatchStatus.MATCHED, MatchStatus.APPROVED],
    });
  });

  it("counts an old price as out of stock, after the ones in stock", async () => {
    const DAY = 24 * 60 * 60 * 1000;
    const row = (link: string, price: number, days: number) => ({
      ...{ partId: "a", link, price, availability: true, name: link, retailer: "shop" },
      updatedAt: new Date(Date.now() - days * DAY),
    });
    retail.findAll.mockResolvedValue([row("old", 100, 15), row("new", 200, 13)]);

    const { a } = await service.offers(["a"]);
    expect(a.map(({ link, availability }) => [link, availability])).toEqual([
      ["new", true],
      ["old", false],
    ]);
  });

  it("gives the offers by part, from the sure links with a price only", async () => {
    const readAt = new Date();
    const row = (partId: string, link: string) => ({
      ...item("CPU", link),
      ...{ partId, status: MatchStatus.MATCHED, updatedAt: readAt },
    });
    retail.findAll.mockResolvedValue([row("a", "1"), row("b", "2"), row("a", "3")]);

    const offers = await service.offers(["a", "b", "c"]);

    expect(Object.keys(offers)).toEqual(["a", "b"]);
    expect(offers.a.map(({ link }) => link)).toEqual(["1", "3"]);
    // Nothing about the review gets out.
    expect(offers.b).toEqual([
      {
        ...{ name: "CPU", price: 1000, link: "2", availability: true, retailer: "shop" },
        updatedAt: readAt.toISOString(),
      },
    ]);
    expect(retail.findAll.mock.calls[0][0].where).toEqual({
      partId: ["a", "b", "c"],
      status: [MatchStatus.MATCHED, MatchStatus.APPROVED],
      price: { [Op.gt]: 0 },
    });
  });

  it("reads the parts of the query once each, and refuses what is not an id", () => {
    const id = "0b0f1c1e-7f0a-4b6e-9d53-0d6c2f1f0a01";

    expect(RetailOffersQuerySchema.parse({ parts: `${id},${id}` })).toEqual({ parts: [id] });
    for (const parts of [undefined, "", "abc"]) {
      expect(RetailOffersQuerySchema.safeParse({ parts }).success).toBe(false);
    }
  });

  it("tries again after the catalog could not be read", async () => {
    parts.findAll.mockRejectedValueOnce(new Error("down"));

    await expect(service.save([item("CPU Intel Core i5-12400F")])).rejects.toThrow("down");
    await service.save([item("CPU Intel Core i5-12400F")]);

    expect(saved()).toMatchObject([{ status: MatchStatus.MATCHED }]);
  });

  describe("decide", () => {
    const { link } = item("");
    const update = jest.fn();

    beforeEach(() => retail.findByPk.mockResolvedValue({ product: Products.CPU, update }));

    it("links the chosen part, or none", async () => {
      parts.findByPk.mockResolvedValue({ id: "x", part: "cpu" });

      await service.decide({ link, partId: "x" });
      await service.decide({ link, partId: null });

      expect(update.mock.calls.map(([values]) => values)).toEqual([
        { partId: "x", status: MatchStatus.APPROVED },
        { partId: null, status: MatchStatus.REJECTED },
      ]);
    });

    it("refuses a part of another product", async () => {
      parts.findByPk.mockResolvedValue({ id: "x", part: "ram" });

      await expect(service.decide({ link, partId: "x" })).rejects.toThrow(BadRequestException);
    });

    it("refuses an unknown product", async () => {
      retail.findByPk.mockResolvedValue(null);

      await expect(service.decide({ link, partId: null })).rejects.toThrow(NotFoundException);
    });
  });

  it("matches again only what changed", async () => {
    const row = (name: string, status: MatchStatus, partId: string | null) => ({
      ...{ link: name, name, product: Products.CPU, status, partId },
      update: jest.fn(),
    });
    const added = row("CPU Intel Core i5-12400F", MatchStatus.UNMATCHED, null);
    const same = row("CPU Intel Core i5-12400", MatchStatus.MATCHED, "i5-12400");
    retail.findAll.mockResolvedValueOnce([added, same]).mockResolvedValue([]);

    await expect(service.rematch()).resolves.toEqual({ checked: 2, changed: 1 });

    expect(added.update).toHaveBeenCalledWith(
      { status: MatchStatus.MATCHED, partId: "i5-12400F" },
      { silent: true }
    );
    expect(same.update).not.toHaveBeenCalled();
  });
});
