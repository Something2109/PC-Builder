import { JSDOM } from "jsdom";

import { Products } from "../types/Enum";
import { CrawlInfo, InternalStage } from "../types/interface";
import MsiCrawler from "./parts/msi";

const fetchInfo = (url: string, product: Products): CrawlInfo<InternalStage.Fetch> => ({
  stage: InternalStage.Fetch,
  product,
  index: 0,
  request: { url: new URL(url) },
  data: {
    [InternalStage.Init]: { url: new URL(url) },
    [InternalStage.Fetch]: "cache-key",
  },
});

const extractInfo = (url: string, product: Products): CrawlInfo<InternalStage.Extract> => ({
  stage: InternalStage.Extract,
  product,
  index: 0,
  request: { url: new URL(url) },
  data: {
    [InternalStage.Init]: { url: new URL(url) },
    [InternalStage.Fetch]: "cache-key",
    [InternalStage.Extract]: null,
  },
});

describe("MSI parts crawler", () => {
  it("builds product list URLs for supported products and returns null otherwise", () => {
    const req = MsiCrawler.path!(Products.MAIN, 2);
    expect(req).toEqual({
      product: Products.MAIN,
      request: {
        url: new URL(
          "https://www.msi.com/api/v1/product/getProductList?product_line=mb&page_number=2&page_size=500"
        ),
      },
    });
    expect(MsiCrawler.path!(Products.CPU, 1)).toBeNull();
  });

  it("extracts specification page requests from product list JSON", async () => {
    const response = new Response(
      JSON.stringify({
        result: {
          getProductList: [{ product_line: "Motherboard", link: "MAG-B650-TOMAHAWK-WIFI" }],
        },
      })
    );
    const result = await MsiCrawler.extract(
      response,
      fetchInfo(
        "https://www.msi.com/api/v1/product/getProductList?product_line=mb&page_number=1&page_size=500",
        Products.MAIN
      )
    );

    expect(result).toEqual({
      raw: [],
      next: [
        {
          product: Products.MAIN,
          request: {
            url: new URL(
              "https://www.msi.com/Motherboard/MAG-B650-TOMAHAWK-WIFI/Specification?originalUrl=https%3A%2F%2Fwww.msi.com%2FMotherboard%2FMAG-B650-TOMAHAWK-WIFI"
            ),
          },
        },
      ],
    });
  });

  it("throws when the product list JSON shape changes", async () => {
    const response = new Response(JSON.stringify({ result: { getProductList: null } }));
    await expect(
      MsiCrawler.extract(
        response,
        fetchInfo("https://www.msi.com/api/v1/product/getProductList", Products.MAIN)
      )
    ).rejects.toThrow("There's possibly a change in the API of https://www.msi.com");
  });

  it("extracts the #product element from HTML and throws when missing", async () => {
    const url = "https://www.msi.com/Motherboard/X/Specification";
    const ok = await MsiCrawler.extract(
      new Response(`<div id="product"><span>spec</span></div>`),
      fetchInfo(url, Products.MAIN)
    );
    expect(ok).toMatchObject({ next: [] });
    expect((ok as { raw: Element[] }).raw).toHaveLength(1);

    await expect(
      MsiCrawler.extract(new Response(`<div>empty</div>`), fetchInfo(url, Products.MAIN))
    ).rejects.toThrow(`Cannot find content table in ${url}`);
  });

  it("parses .table-specifications, .pdtb and .container-fluid table layouts", async () => {
    const url =
      "https://www.msi.com/Motherboard/X/Specification?originalUrl=https://www.msi.com/Motherboard/X";

    const specsDoc = new JSDOM(`
      <div id="product">
        <div class="text-center"><h3>MAG B650</h3></div>
        <div class="img-container"><img src="https://www.msi.com/img.png" /></div>
        <div class="table-specifications">
          <div class="row"><div>Socket</div><div>AM5</div></div>
        </div>
      </div>
    `).window.document.getElementById("product")!;
    expect(await MsiCrawler.parse!(specsDoc, extractInfo(url, Products.MAIN))).toEqual({
      url: "https://www.msi.com/Motherboard/X",
      Model: "MAG B650",
      img: "https://www.msi.com/img.png",
      Socket: "AM5",
    });

    const pdtbDoc = new JSDOM(`
      <div id="product">
        <div class="pdtb">
          <div class="td"><span>Chipset</span>B650</div>
        </div>
      </div>
    `).window.document.getElementById("product")!;
    expect(await MsiCrawler.parse!(pdtbDoc, extractInfo(url, Products.MAIN))).toEqual({
      url: "https://www.msi.com/Motherboard/X",
      Chipset: "B650",
    });

    const tableDoc = new JSDOM(`
      <div id="product">
        <div class="container-fluid">
          <table><tr><th>Memory</th><td>DDR5</td></tr></table>
        </div>
      </div>
    `).window.document.getElementById("product")!;
    expect(await MsiCrawler.parse!(tableDoc, extractInfo(url, Products.MAIN))).toEqual({
      url: "https://www.msi.com/Motherboard/X",
      Memory: "DDR5",
    });
  });

  it("throws when none of the known specification table elements exist", async () => {
    const empty = new JSDOM(`<div id="product"></div>`).window.document.getElementById("product")!;
    await expect(
      MsiCrawler.parse!(
        empty,
        extractInfo("https://www.msi.com/Motherboard/X/Specification", Products.MAIN)
      )
    ).rejects.toThrow("Cannot find table");
  });
});
