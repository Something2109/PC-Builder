import { JSDOM } from "jsdom";

import { Products } from "../types/Enum";
import { CrawlInfo, InternalStage } from "../types/interface";
import AnphatCrawler from "./sellers/anphat";

const makeFetchInfo = (url: string, product: Products): CrawlInfo<InternalStage.Fetch> => ({
  stage: InternalStage.Fetch,
  product,
  index: 0,
  request: url,
  data: {
    [InternalStage.Init]: { url: new URL(url) },
    [InternalStage.Fetch]: "cache-key",
  },
});

const makeExtractInfo = (url: string, product: Products): CrawlInfo<InternalStage.Extract> => ({
  stage: InternalStage.Extract,
  product,
  index: 0,
  request: url,
  data: {
    [InternalStage.Init]: { url: new URL(url) },
    [InternalStage.Fetch]: "cache-key",
    [InternalStage.Extract]: null,
  },
});

describe("AnPhat seller crawler", () => {
  it("builds paginated category URLs and returns null for unmapped products", () => {
    expect(AnphatCrawler.path!(Products.CPU, 2)).toEqual({
      product: Products.CPU,
      request: new URL("https://www.anphatpc.com.vn/cpu-bo-vi-xu-ly.html?page=2"),
    });
    expect(AnphatCrawler.path!(Products.GPU, 1)).toBeNull();
  });

  it("extracts only items inside #js-product-list-container and queues the next page", async () => {
    const url = "https://www.anphatpc.com.vn/cpu-bo-vi-xu-ly.html?page=1";
    const result = (await AnphatCrawler.extract(
      new Response(`
        <div id="js-product-list-container"><div class="p-item">Real</div></div>
        <div id="related"><div class="p-item">Related</div></div>
      `),
      makeFetchInfo(url, Products.CPU)
    )) as { raw: Element[]; next: unknown[] };

    expect(result.raw).toHaveLength(1);
    expect(result.next).toEqual([AnphatCrawler.path!(Products.CPU, 2)!]);

    const empty = await AnphatCrawler.extract(
      new Response(`<div>No products</div>`),
      makeFetchInfo("https://www.anphatpc.com.vn/cpu-bo-vi-xu-ly.html?page=9", Products.CPU)
    );
    expect(empty).toEqual({ raw: [], next: [] });
  });

  it("parses product elements into validated retail product objects", async () => {
    const el = new JSDOM(`
      <div class="p-item">
        <a class="p-name" href="/cpu-ryzen-5.html">  AMD Ryzen 5 7600  </a>
        <span class="p-price">5.290.000 đ</span>
        <img class="fit-img" data-src="https://anphatpc.com.vn/media/ryzen5.jpg" />
        <button class="btn-in-stock">Còn hàng</button>
      </div>
    `).window.document.querySelector(".p-item")!;

    expect(
      await AnphatCrawler.parse!(
        el,
        makeExtractInfo("https://www.anphatpc.com.vn/cpu-bo-vi-xu-ly.html?page=1", Products.CPU)
      )
    ).toEqual({
      name: "AMD Ryzen 5 7600",
      price: 5290000,
      link: "https://www.anphatpc.com.vn/cpu-ryzen-5.html",
      img: "https://anphatpc.com.vn/media/ryzen5.jpg",
      availability: true,
    });
  });
});
