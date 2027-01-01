import { JSDOM } from "jsdom";

import { Products } from "../types/Enum";
import { CrawlInfo, InternalStage } from "../types/interface";
import KccshopCrawler from "./sellers/kccshop";

const makeFetchInfo = (product: Products, page = 1): CrawlInfo<InternalStage.Fetch> => {
  const url = KccshopCrawler.path!(product, page)!.request as URL;
  return {
    stage: InternalStage.Fetch,
    product,
    index: 0,
    request: url,
    data: {
      [InternalStage.Init]: { url },
      [InternalStage.Fetch]: "cache-key",
    },
  };
};

const makeExtractInfo = (product: Products): CrawlInfo<InternalStage.Extract> => ({
  ...makeFetchInfo(product, 1),
  stage: InternalStage.Extract,
  data: {
    ...makeFetchInfo(product, 1).data,
    [InternalStage.Extract]: null,
  },
});

describe("KCCShop seller crawler", () => {
  it("builds paginated category URLs and returns null for unmapped products", () => {
    expect(KccshopCrawler.path!(Products.CPU, 2)).toEqual({
      product: Products.CPU,
      request: new URL("https://kccshop.vn/cpu-bo-vi-xu-ly/?page=2"),
    });
    expect(KccshopCrawler.path!(Products.GPU, 1)).toBeNull();
  });

  it("extracts items from #js-category-holder and queues the next page", async () => {
    const result = (await KccshopCrawler.extract(
      new Response(`<div id="js-category-holder"><div class="p-item">Item</div></div>`),
      makeFetchInfo(Products.CPU, 1)
    )) as { raw: Element[]; next: unknown[] };

    expect(result.raw).toHaveLength(1);
    expect(result.next).toEqual([KccshopCrawler.path!(Products.CPU, 2)!]);

    const empty = await KccshopCrawler.extract(
      new Response(`<div id="js-category-holder"></div>`),
      makeFetchInfo(Products.CPU, 3)
    );
    expect(empty).toEqual({ raw: [], next: [] });
  });

  it("returns an empty array for .alert-mess pages and throws on unexpected markup", async () => {
    expect(
      await KccshopCrawler.extract(
        new Response(`<div class="alert-mess">No products</div>`),
        makeFetchInfo(Products.CPU, 1)
      )
    ).toEqual([]);

    await expect(
      KccshopCrawler.extract(new Response(`<div>Unknown layout</div>`), makeFetchInfo(Products.CPU))
    ).rejects.toThrow("There's possibly a change in the API of https://kccshop.vn");
  });

  it("parses product elements into validated retail product objects", async () => {
    const el = new JSDOM(`
      <div class="p-item">
        <a class="p-img" href="/cpu-intel-i5"><img src="/media/i5.jpg" /></a>
        <div class="p-name">Intel Core i5</div>
        <div class="p-price">4.990.000 đ</div>
        <span class="color-green">Còn hàng</span>
      </div>
    `).window.document.querySelector(".p-item")!;

    expect(await KccshopCrawler.parse!(el, makeExtractInfo(Products.CPU))).toEqual({
      name: "Intel Core i5",
      price: 4990000,
      link: "https://kccshop.vn/cpu-intel-i5",
      img: "https://kccshop.vn/media/i5.jpg",
      availability: true,
    });
  });
});
