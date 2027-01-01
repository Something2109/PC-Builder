import { Products } from "../types/Enum";
import { CrawlInfo, InternalStage } from "../types/interface";
import HacomCrawler from "./sellers/hacom";

const makeFetchInfo = (product: Products, page = 1): CrawlInfo<InternalStage.Fetch> => {
  const req = HacomCrawler.path!(product, page)!.request as { url: URL } & RequestInit;
  return {
    stage: InternalStage.Fetch,
    product,
    index: 0,
    request: req,
    data: {
      [InternalStage.Init]: req,
      [InternalStage.Fetch]: "cache-key",
    },
  };
};

describe("Hacom seller crawler", () => {
  it("builds POST requests with paged SearchModel bodies and returns null for unmapped products", () => {
    const req = HacomCrawler.path!(Products.CPU, 2)!;
    expect(req.product).toBe(Products.CPU);
    expect((req.request as { url: URL } & RequestInit).url.toString()).toBe(
      "https://apis-web.hacom.vn/api-client/api/v1/TblItemV/get-list"
    );
    expect((req.request as RequestInit).method).toBe("POST");
    expect(JSON.parse((req.request as RequestInit).body as string)).toEqual({
      isCount: false,
      SearchModel: { skip: 60, take: 60, categoryId: ["31"] },
    });
    expect(HacomCrawler.path!(Products.GPU, 1)).toBeNull();
  });

  it("extracts items and queues the next page only when the page is non-empty", async () => {
    const item = {
      itemName: "Intel Core i5-14600K",
      unitSellingPrice: 7990000,
      url: "cpu-intel-core-i5-14600k",
      primaryImage: "https://hacom.vn/img/i5.jpg",
      onhandQuantity: 5,
    };

    const page1 = await HacomCrawler.extract(
      new Response(JSON.stringify({ total: 100, data: [item] })),
      makeFetchInfo(Products.CPU, 1)
    );
    expect(page1).toEqual({
      raw: [item],
      next: [HacomCrawler.path!(Products.CPU, 2)!],
    });

    const empty = await HacomCrawler.extract(
      new Response(JSON.stringify({ total: 100, data: [] })),
      makeFetchInfo(Products.CPU, 2)
    );
    expect(empty).toEqual({ raw: [], next: [] });
  });

  it("throws when the response data field is not an array", async () => {
    await expect(
      HacomCrawler.extract(
        new Response(JSON.stringify({ total: 0, data: null })),
        makeFetchInfo(Products.CPU, 1)
      )
    ).rejects.toThrow("There's possibly a change in the API of https://apis-web.hacom.vn");
  });

  it("parses retail products and computes availability from price and quantity", async () => {
    const info = {
      ...makeFetchInfo(Products.CPU, 1),
      stage: InternalStage.Extract,
      data: {
        ...makeFetchInfo(Products.CPU, 1).data,
        [InternalStage.Extract]: null,
      },
    } as CrawlInfo<InternalStage.Extract>;

    expect(
      await HacomCrawler.parse!(
        {
          itemName: "Intel Core i5-14600K",
          unitSellingPrice: 7990000,
          url: "cpu-intel-core-i5-14600k",
          primaryImage: "https://hacom.vn/img/i5.jpg",
          onhandQuantity: 3,
        },
        info
      )
    ).toEqual({
      name: "Intel Core i5-14600K",
      price: 7990000,
      link: "https://hacom.vn/cpu-intel-core-i5-14600k",
      img: "https://hacom.vn/img/i5.jpg",
      availability: true,
    });

    expect(
      await HacomCrawler.parse!(
        {
          itemName: "Out of stock CPU",
          unitSellingPrice: 7990000,
          url: "cpu-oos",
          primaryImage: "https://hacom.vn/img/oos.jpg",
          onhandQuantity: 0,
        },
        info
      )
    ).toMatchObject({ availability: false });
  });
});
