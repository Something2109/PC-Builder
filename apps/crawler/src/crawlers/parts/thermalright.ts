import { JSDOM } from "jsdom";

import { Products } from "../../types/Enum";
import { APIWebsiteInfo, RequestObject } from "../../types/interface";

const domain = "https://www.thermalright.com";
/** The highest number the API gives at once. */
const PAGE_SIZE = 100;

/** The categories of the shop API (WooCommerce), with the ones of the discontinued products. */
const mapping: { [key in Products]?: string } = {
  [Products.COOLER]: "16,69",
  [Products.AIO]: "100,74",
  [Products.FAN]: "19,67",
  [Products.PSU]: "136",
  [Products.CASE]: "373",
};

type Product = {
  name: string;
  permalink: string;
  short_description: string;
  description: string;
  images: { src: string }[];
  categories: { slug: string }[];
  attributes: { name: string; terms: { name: string }[] }[];
};

const readLines = (html: string) => {
  const lines = html.replace(/<br\s*\/?>|<\/(?:p|li|div|h\d|tr|td)>/gi, "\n");
  const text = new JSDOM(lines).window.document.body.textContent ?? "";
  return text
    .split("\n")
    .map((line) => line.replace(/[\s\u00a0]+/g, " ").trim())
    .filter(Boolean);
};

/** `TL-N12W-R9 FAN Spec`, `TL—H12-X28-S SPECIFICATION`, or only the model of the fan. */
const FAN_TITLE = /^(T[A-Z]*[-—].*?|FAN)(?:\s+(?:FAN\s+)?SPEC(?:IFICATION)?)?$/i;

/** The `name: value` lines. The ones under the title of a fan are named after it. */
function readSpecification(lines: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  let fans = 0;
  let prefix = "";

  for (const line of lines) {
    const [, name, value] = line.match(/^([^:：]{1,60}?)\s*[:：]\s*(.*)$/) ?? [];
    if (!name) continue;

    const title = value ? undefined : name.match(FAN_TITLE)?.[1];
    if (title) {
      fans++;
      const fan = fans > 1 ? `Fan ${fans}` : "Fan";
      result[fan] = title;
      prefix = `${fan} - `;
    } else if (value) {
      result[prefix + name] ??= value;
    }
  }
  return result;
}

const CrawlInfo: APIWebsiteInfo<Product, Record<string, string>> = {
  domain,

  path(product: Products, page = 1) {
    const category = mapping[product];
    if (!category) return null;

    const url = new URL("/wp-json/wc/store/v1/products", domain);
    url.searchParams.set("category", category);
    url.searchParams.set("per_page", String(PAGE_SIZE));
    url.searchParams.set("page", String(page));
    return { request: { url }, product };
  },

  async extract(response, info) {
    const { url } = info.request as RequestObject;
    const raw: Product[] = await response.json();
    if (!Array.isArray(raw)) {
      throw new Error(`There's possibly a change in the API ${url.href}`);
    }

    const next = this.path!(info.product, Number(url.searchParams.get("page")) + 1);
    return { raw, next: raw.length === PAGE_SIZE && next ? [next] : [] };
  },

  async parse(product) {
    const result: Record<string, string> = {
      url: product.permalink,
      Model: readLines(product.name).join(" "),
      Category: product.categories.map(({ slug }) => slug).join(", "),
      ...readSpecification(
        [product.short_description, product.description].flatMap((html) => readLines(html))
      ),
    };
    if (product.images[0]) result["img"] = product.images[0].src;
    // What the filters of the shop use, such as the form factor of the power supplies
    for (const { name, terms } of product.attributes) {
      result[`Filter ${name}`] = terms.map((term) => term.name).join(", ");
    }
    return result;
  },
};

export default CrawlInfo;
