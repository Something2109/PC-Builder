import { JSDOM } from "jsdom";

import { Products } from "../../types/Enum";
import { APIWebsiteInfo } from "../../types/interface";

const domain = "https://odinapi.asus.com";
const mapping: { [key in Products]?: string } = {
  [Products.GRAPHIC_CARD]: "graphics-cards",
  [Products.MAIN]: "motherboards",
  [Products.PSU]: "power-supply-units",
  [Products.CASE]: "cases",
  [Products.AIO]: "cooling",
};

/** The most products asked at once. The API fails when the size or the page is missing. */
const PAGE_SIZE = 100;

const CrawlInfo: APIWebsiteInfo<Element, Record<string, string>> = {
  domain,

  path(product: Products, page = 1) {
    if (mapping[product]) {
      const url = new URL(`${domain}/recent-data/apiv2/SeriesFilterResult`);

      url.searchParams.set("SystemCode", "asus");
      url.searchParams.set("WebsiteCode", "global");
      url.searchParams.set("ProductLevel1Code", "motherboards-components");
      url.searchParams.set("ProductLevel2Code", mapping[product]);
      url.searchParams.set("PageSize", PAGE_SIZE.toString());
      url.searchParams.set("PageIndex", page.toString());

      return { request: { url }, product };
    }

    return null;
  },

  async extract(response, info) {
    const requestUrl = new URL(
      typeof info.request === "string" ? info.request : (info.request as any).url || info.request
    );

    if (requestUrl.toString().includes("SeriesFilterResult")) {
      const data = await response.json();
      if (!data || !data.Result || !Array.isArray(data.Result.ProductList)) {
        throw new Error(`There's possibly a change in the API of ${domain}`);
      }

      const next = data.Result.ProductList.map((raw: { ProductURL: string }) => {
        const url: string = raw.ProductURL;
        const requestUrl = new URL(`${url}${url.includes("rog") ? "" : "tech"}spec`);
        requestUrl.searchParams.set("originalUrl", url);

        return {
          request: {
            url: requestUrl,
          },
          product: info.product,
          productUrl: url,
        };
      });

      const page = Number(requestUrl.searchParams.get("PageIndex"));
      if (page * PAGE_SIZE < data.Result.TotalCount) next.push(this.path!(info.product, page + 1)!);

      return { raw: [], next };
    }

    const list: Element[] = [];

    const dom = new JSDOM(await response.text()).window.document;
    const url = new URL(
      typeof info.request === "string" ? info.request : (info.request as any).url || info.request
    );
    let table = dom.getElementById("productTableBody");
    if (url.hostname.includes("rog")) {
      table = dom.querySelector(".specContent");
    }

    if (!table) {
      throw new Error(`Cannot find content table in ${url}`);
    }

    list.push(table);

    return { raw: list, next: [] };
  },

  async parse(raw, info) {
    const result: Record<string, string> = {
      Model: "",
    };
    const url = new URL(
      typeof info.request === "string" ? info.request : (info.request as any).url || info.request
    );
    const originalUrl = url.searchParams.get("originalUrl");
    if (originalUrl) result["url"] = originalUrl;

    // The build of the site changes the start and the end of the class names, not their middle
    let rowClass = '[class*="__rowTable__"]',
      titleClass = '[class*="rowTableTitle"]',
      contentClass = ".rowTableItemViewBox",
      imgClass = '[class*="__rowImage__"] img';

    if (raw.id !== "productTableBody") {
      rowClass = '[class*="__productSpecItemRow__"]';
      titleClass = '[class*="__productSpecItemTitle__"]';
      contentClass = '[class*="__productSpecItemContent__"]';
      imgClass = '[class*="__productSpecItemImage__"] img';

      result["Model"] = raw.querySelector('[class*="__specProductName__"]')?.textContent?.trim()!;
    }

    result["img"] = raw.querySelector(imgClass)?.getAttribute("src")!;
    raw.querySelectorAll(rowClass).forEach((row: Element) => {
      const title = row.querySelector(titleClass)?.textContent?.trim();
      const content = row.querySelector(contentClass);
      if (title && content && content.textContent) {
        result[title] = content.textContent.trim();
      }
    });
    return result;
  },
};

export default CrawlInfo;
