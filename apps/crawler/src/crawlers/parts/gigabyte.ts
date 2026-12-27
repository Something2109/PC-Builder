import { JSDOM } from "jsdom";

import { Products } from "../../types/Enum";
import { APIWebsiteInfo, RequestObject, RequestOptions } from "../../types/interface";

const domain = "https://www.gigabyte.com";
const mapping: { [key in Products]?: string } = {
  [Products.GRAPHIC_CARD]: "3",
  [Products.MAIN]: "2",
  [Products.RAM]: "53",
  [Products.SSD]: "54",
  [Products.PSU]: "41",
  [Products.CASE]: "9",
  [Products.AIO]: "40",
};

const PAGE_SIZE = 500;

/** The address of a request: a page extracted by hand comes without the rest. */
const requestUrl = (request: RequestOptions["request"]) =>
  new URL(typeof request === "string" || request instanceof URL ? request : request.url);

const CrawlInfo: APIWebsiteInfo<Element, Record<string, string>> = {
  domain,

  // The Crawl-delay of its robots.txt, there for a single robot only
  delayMs: 5000,

  path(product: Products, page = 1) {
    if (mapping[product]) {
      const url = new URL(`${domain}/Ajax/Product/GetConsumerListPageInfo`);

      // As text: the crawler compares it to tell the pages apart
      const body = new URLSearchParams({
        ClassKey: mapping[product],
        PageSize: PAGE_SIZE.toString(),
        PageNumber: page.toString(),
      }).toString();

      return {
        request: {
          url,
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body,
        },
        product,
      };
    }

    return null;
  },

  async extract(response, info) {
    const url = requestUrl(info.request);
    const dom = new JSDOM(await response.text()).window.document;

    if (url.pathname.includes("GetConsumerListPageInfo")) {
      const items = [...dom.querySelectorAll(".product_list_box")];
      const total = Number(dom.querySelector("#TotalDataCount")?.getAttribute("value"));
      if (!items.length || !total) {
        throw new Error(`There's possibly a change in the product list of ${domain}`);
      }

      const next: RequestOptions[] = items.map((raw) => {
        const productUrl = `${domain}${raw
          .querySelector(".product_list_box_info_ImageLink")!
          .getAttribute("href")}`;
        // Without a protocol: `//static.gigabyte.com/...`
        const img = raw
          .querySelector(".js-rwdWebp_Item-Image.css-Item-ImagePicture img")
          ?.getAttribute("data-src");
        const model = raw.querySelector(".product_info_Name")?.textContent?.trim();

        const nextUrl = new URL(`${productUrl}/sp`);
        if (img) nextUrl.searchParams.set("img", new URL(img, domain).href);
        if (model) nextUrl.searchParams.set("model", model);

        return {
          request: {
            url: nextUrl,
          },
          product: info.product,
          productUrl,
        };
      });

      const { body } = info.request as RequestObject;
      const page = Number(new URLSearchParams(body as string).get("PageNumber"));
      if (page * PAGE_SIZE < total) next.push(this.path!(info.product, page + 1)!);
      return { raw: [], next };
    }

    // The desktop version of the page has the same list again
    const list = dom.querySelector(".mobile-content-spec-list");
    if (!list?.querySelector(".spec-item-list")) {
      throw new Error(`There's possibly a change in the specification page ${url.href}`);
    }

    return { raw: [list], next: [] };
  },

  async parse(raw, info) {
    const { origin, pathname, searchParams } = requestUrl(info.request);
    const result: Record<string, string> = { url: origin + pathname.replace(/\/sp$/, "") };

    const img = searchParams.get("img");
    if (img) result["img"] = img;
    const model =
      searchParams.get("model") ??
      raw.ownerDocument.querySelector(".model-base-info-title")?.textContent?.trim();
    if (model) result["Model"] = model;

    raw.querySelectorAll(".spec-item-list").forEach((row) => {
      const title = row.querySelector(".spec-title > div")?.textContent?.trim();
      const content = row.querySelector(".spec-desc > div");
      // As HTML: the mapper splits the values at the line breaks
      if (title && content) result[title] = content.innerHTML;
    });

    return result;
  },
};

export default CrawlInfo;
