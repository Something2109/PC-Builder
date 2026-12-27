import { JSDOM } from "jsdom";

import { Products } from "../../types/Enum";
import { APIWebsiteInfo, RequestObject, RequestOptions } from "../../types/interface";

const domain = "https://www.deepcool.com";

type List = {
  /** The page listing every product of a category at once. */
  path: string;
  /** Only known by the scripts of the page: a different address for the lists sharing one. */
  type?: string;
  /** The links to the products of this kind. */
  links: RegExp;
};

/**
 * The website has a JSON of its products for the search box (`/json/searchresult.json`), but only
 * with their names and links. These pages also tell the sockets of the coolers, the size of the
 * cases and the cables of the power supplies, which are not in the specifications.
 */
const mapping: { [key in Products]?: List } = {
  [Products.CASE]: { path: "/products/Cases/index.shtml", links: /^\/products\/Cases\// },
  [Products.PSU]: {
    path: "/products/PowerSupplyUnits/index.shtml",
    links: /^\/products\/PowerSupplyUnits\//,
  },
  [Products.COOLER]: {
    path: "/products/Cooling/index.shtml",
    type: "CPU_AIR_COOLERS",
    links: /^\/products\/Cooling\/cpuaircoolers\//,
  },
  [Products.AIO]: {
    path: "/products/Cooling/index.shtml",
    type: "CPU_LIQUID_COOLERS",
    links: /^\/products\/Cooling\/cpuliquidcoolers\//,
  },
  [Products.FAN]: {
    path: "/products/Cooling/index.shtml",
    type: "FANS",
    links: /^\/products\/Cooling\/fans\//,
  },
};

/** A space for the line breaks and the invisible characters of some names. */
const readText = (element: Element | null) =>
  (element?.textContent ?? "").replace(/[\s\x7f]+/g, " ").trim();

/** The classes telling about the product, which the filters of the list use. */
function readTags(card: Element): string {
  const layout = /^(?:col-.*|padding\d+|product-list)$/;
  return [...card.classList].filter((name) => !layout.test(name)).join(" ");
}

/** The pages of the products of one kind, those of the other colors too, with their tags. */
function readList(document: Document, links: RegExp): Map<string, string> {
  const result = new Map<string, string>();
  for (const card of document.querySelectorAll(".product-list")) {
    const paths = [
      card.querySelector("a.clickimglink")?.getAttribute("href"),
      ...[...card.querySelectorAll("[data-link]")].map((color) => color.getAttribute("data-link")),
    ];
    for (const path of paths) {
      if (path && links.test(path) && !result.has(path)) result.set(path, readTags(card));
    }
  }
  return result;
}

/** `SATA x4 | X2`: the connectors of a cable, and how many of these cables there are. */
function readCables(document: Document): string {
  const texts = [...document.querySelectorAll(".wiretext")].map(readText);
  return texts
    .flatMap((text, index) => (/^X\s*\d+$/i.test(text) ? [`${texts[index - 1]} | ${text}`] : []))
    .join("<br>");
}

const CrawlInfo: APIWebsiteInfo<Document, Record<string, string>> = {
  domain,

  path(product: Products) {
    const list = mapping[product];
    if (!list) return null;

    const url = new URL(list.path, domain);
    if (list.type) {
      url.searchParams.set("filter", "true");
      url.searchParams.set("type", list.type);
    }
    return { request: { url }, product };
  },

  async extract(response, info) {
    const { url } = info.request as RequestObject;
    const { document } = new JSDOM(await response.text()).window;

    const list = mapping[info.product];
    if (list?.path === url.pathname) {
      const products = readList(document, list.links);
      if (products.size === 0) {
        throw new Error(`There's possibly a change in the product list ${url.href}`);
      }

      const next: RequestOptions[] = [...products].map(([path, tags]) => {
        const page = new URL(path, domain);
        // After the #, so that it is not sent to the website
        page.hash = new URLSearchParams({ tags }).toString();
        return { request: { url: page }, product: info.product, productUrl: page };
      });
      return { raw: [], next };
    }

    if (!document.querySelector("table.product_design_font14 td")) {
      throw new Error(`There's possibly a change in the specification page ${url.href}`);
    }
    return { raw: [document], next: [] };
  },

  async parse(document, info) {
    const { origin, pathname, hash } = (info.request as RequestObject).url;
    const result: Record<string, string> = {
      url: origin + pathname,
      Model:
        readText(document.querySelector(".uniqueproductname")) ||
        document.title.replace(/\s+-\s+DeepCool$/i, "").trim(),
    };

    const img = document.querySelector('img[src*="/Gallery/800X800/"]')?.getAttribute("src");
    if (img) result["img"] = new URL(img, domain).href;
    const tags = new URLSearchParams(hash.slice(1)).get("tags");
    if (tags) result["Tags"] = tags;

    document.querySelectorAll("table.product_design_font14 tr").forEach((row) => {
      const [title, content] = row.querySelectorAll("td");
      const key = readText(title ?? null);
      // As HTML: the mapper splits the values at the line breaks
      if (key && content) result[key] ??= content.innerHTML.trim();
    });

    const cables = readCables(document);
    if (cables) result["Cables"] = cables;
    return result;
  },
};

export default CrawlInfo;
