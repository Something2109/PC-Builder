import { JSDOM } from "jsdom";

import { Products } from "../types/Enum";
import { CrawlInfo, InternalStage } from "../types/interface";
import KingstonCrawler from "./parts/kingston";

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

describe("Kingston parts crawler", () => {
  it("builds listing URLs for RAM and SSD and returns null for other products", () => {
    expect(KingstonCrawler.path!(Products.RAM, 1)).toEqual({
      product: Products.RAM,
      request: { url: new URL("https://www.kingston.com/en/memory") },
    });
    expect(KingstonCrawler.path!(Products.SSD, 1)).toEqual({
      product: Products.SSD,
      request: { url: new URL("https://www.kingston.com/en/ssd") },
    });
    expect(KingstonCrawler.path!(Products.CPU, 1)).toBeNull();
  });

  it("extracts product page requests from listing pages and documents from detail pages", async () => {
    const listing = new Response(`
      <a class="c-productCard4__image" href="/en/ssd/kc3000">
        <img src="https://media.kingston.com/kc3000.jpg" />
      </a>
    `);
    const listingResult = await KingstonCrawler.extract(
      listing,
      fetchInfo("https://www.kingston.com/en/ssd", Products.SSD)
    );
    expect(listingResult).toEqual({
      raw: [],
      next: [
        {
          product: Products.SSD,
          request: {
            url: new URL(
              "https://www.kingston.com/en/ssd/kc3000?originalUrl=https%3A%2F%2Fwww.kingston.com%2Fen%2Fssd%2Fkc3000&img=https%3A%2F%2Fmedia.kingston.com%2Fkc3000.jpg"
            ),
          },
        },
      ],
    });

    const detailResult = (await KingstonCrawler.extract(
      new Response(`<h1 id="headline">KC3000</h1>`),
      fetchInfo("https://www.kingston.com/en/ssd/kc3000", Products.SSD)
    )) as { raw: Document[]; next: unknown[] };
    expect(detailResult.raw).toHaveLength(1);
    expect(detailResult.next).toEqual([]);
  });

  it("parses headless specification tables and returns metadata only when thead exists", async () => {
    const url =
      "https://www.kingston.com/en/ssd/kc3000?originalUrl=https://www.kingston.com/en/ssd/kc3000&img=https://media.kingston.com/kc3000.jpg";

    const doc = new JSDOM(`
      <h1 id="headline">KC3000</h1>
      <table class="c-table__main">
        <tbody>
          <tr><td>Form Factor</td><td>M.2 2280</td></tr>
          <tr><td>Interface</td><td>PCIe 4.0 x4 NVMe</td></tr>
        </tbody>
      </table>
    `).window.document;
    expect(await KingstonCrawler.parse!(doc, extractInfo(url, Products.SSD))).toEqual({
      url: "https://www.kingston.com/en/ssd/kc3000",
      img: "https://media.kingston.com/kc3000.jpg",
      Model: "KC3000",
      "Form Factor": "M.2 2280",
      Interface: "PCIe 4.0 x4 NVMe",
    });

    const withHead = new JSDOM(`
      <table class="c-table__main">
        <thead><tr><th>Capacity</th></tr></thead>
        <tbody><tr><td>1TB</td></tr></tbody>
      </table>
    `).window.document;
    expect(await KingstonCrawler.parse!(withHead, extractInfo(url, Products.SSD))).toEqual({
      url: "https://www.kingston.com/en/ssd/kc3000",
      img: "https://media.kingston.com/kc3000.jpg",
    });
  });

  it("throws when the specification table is missing", async () => {
    const doc = new JSDOM(`<div>No table</div>`).window.document;
    await expect(
      KingstonCrawler.parse!(doc, extractInfo("https://www.kingston.com/en/ssd/x", Products.SSD))
    ).rejects.toThrow("Cannot find content table");
  });
});
