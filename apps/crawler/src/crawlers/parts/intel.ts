import { JSDOM } from "jsdom";

import { Products } from "../../types/Enum";
import { APIWebsiteInfo, RequestObject, RequestOptions } from "../../types/interface";

const domain = "https://www.intel.com";
/** The request the Advanced Search page loads its list with, 50 products at a time. */
const searchPath = "/libs/apps/intel/support/ark/advancedFilterSearch";
const mapping: { [key in Products]?: string } = {
  [Products.CPU]: "873",
};

type ProductPage = { url: string; document: Document };

function path(product: Products, page = 1): RequestOptions | null {
  const productType = mapping[product];
  if (!productType) return null;

  const url = new URL(searchPath, domain);
  url.searchParams.set("productType", productType);
  url.searchParams.set("forwardPath", "/content/www/us/en/ark/featurefilter.html");
  url.searchParams.set("pageNo", page.toString());
  return { request: { url }, product };
}

/** One address for each product, so that it is only crawled once. */
function productUrl(href: string): URL {
  const [match] = href.match(/\/content\/www\/us\/en\/products\/sku\/\d+\/[^/?#]+\//) ?? [];
  if (!match) throw new Error(`Cannot read the address of the product ${href}`);
  return new URL(`${match}specifications.html`, domain);
}

/** The text of an element without its buttons (help, copy). */
function readText(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  copy.querySelectorAll("button").forEach((button) => button.remove());
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
}

/**
 * The name in the title, which also has a `Specifications` element.
 * A few products still have the older layout, without a `h1`.
 */
function readModel(document: Document): string {
  const title = document.querySelector("h1") ?? document.querySelector(".product-details h2");
  const nodes = [...(title?.childNodes ?? [])];
  const text = nodes.filter(({ nodeType }) => nodeType === document.TEXT_NODE);
  return text
    .map(({ textContent }) => textContent)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The names and values of the specification, in the current layout or the older one. */
function readRows(document: Document): [string, string][] {
  return [...document.querySelectorAll("tr, .tech-section-row")].flatMap((row) => {
    const name = row.querySelector(".row-key, .tech-label");
    const value = row.querySelector(".row-value, .tech-data");
    return name && value ? [[readText(name), readText(value)] as [string, string]] : [];
  });
}

const CrawlInfo: APIWebsiteInfo<ProductPage, Record<string, string>> = {
  domain,

  path,

  async extract(response, info) {
    const url = new URL((info.request as RequestObject).url);
    const { document } = new JSDOM(await response.text()).window;

    if (url.pathname === searchPath) {
      // The website answers with its home page when it does not know the search
      const table = document.querySelector("#product-table");
      if (!table) throw new Error(`Cannot find the list of processors in ${url}`);

      const page = Number(url.searchParams.get("pageNo"));
      const products = [...table.querySelectorAll(".ark-product-name a")];
      if (products.length === 0) {
        if (page === 1) throw new Error(`Cannot find any processor in the list ${url}`);
        // The page after the last one
        return { raw: [], next: [] };
      }

      const next: RequestOptions[] = products.map((link) => {
        const url = productUrl(link.getAttribute("href") ?? "");
        return { request: { url }, product: info.product, productUrl: url };
      });
      return { raw: [], next: [...next, path(info.product, page + 1)!] };
    }

    if (!readModel(document) || readRows(document).length === 0) {
      throw new Error(`Cannot find the specification in ${url}`);
    }
    return { raw: [{ url: url.href, document }], next: [] };
  },

  async parse({ url, document }) {
    return { url, Model: readModel(document), ...Object.fromEntries(readRows(document)) };
  },
};

export default CrawlInfo;
