import { JSDOM } from "jsdom";

import { Products } from "../../types/Enum";
import { APIWebsiteInfo, RequestObject } from "../../types/interface";

const domain = "https://lian-li.com";
/** The highest number the API gives at once. */
const PAGE_SIZE = 100;

/** The categories of the shop API (WooCommerce). */
const mapping: { [key in Products]?: string } = {
  [Products.CASE]: "155",
  [Products.PSU]: "418",
  [Products.AIO]: "532",
  [Products.FAN]: "1024",
};

type Product = {
  name: string;
  permalink: string;
  description: string;
  images: { src: string }[];
};

const readText = (element: Element) =>
  (element.textContent ?? "")
    .split("\n")
    .map((line) => line.replace(/[\s\u00a0]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");

/** The cells of a table, with the joined ones in each of their columns and rows. */
function readGrid(table: HTMLTableElement): string[][] {
  const grid: string[][] = [...table.rows].map(() => []);
  [...table.rows].forEach((row, y) => {
    let x = 0;
    for (const cell of row.cells) {
      while (grid[y][x] !== undefined) x++;
      const text = readText(cell);
      for (const line of grid.slice(y, y + (cell.rowSpan || 1))) {
        for (let i = 0; i < cell.colSpan; i++) line[x + i] = text;
      }
    }
  });
  return grid;
}

/** The first column has the names, each other one is a model. */
function readModels(table: HTMLTableElement): Record<string, string>[] {
  const grid = readGrid(table);
  const width = Math.max(0, ...grid.map((row) => row.length));
  return Array.from({ length: Math.max(0, width - 1) }, (_, i) => {
    const model: Record<string, string> = {};
    for (const [name, ...values] of grid) {
      // A title is one cell over the whole table
      if (!name || !values[i] || values[i] === name) continue;
      model[name.replace(/\n/g, " ")] ??= values[i];
    }
    return model;
  }).filter((model) => Object.keys(model).length > 0);
}

/** One document for the whole page, as each one takes a lot of memory. */
function readProduct({ name, permalink, description, images }: Product) {
  const html = description.replace(/\s+/g, " ").replace(/<br\s*\/?>|<\/(?:p|li|div)>/gi, "\n");
  const { window } = new JSDOM(`<h1>${name}</h1>${html}`);
  const common: Record<string, string> = {
    url: permalink,
    Product: readText(window.document.querySelector("h1")!),
  };
  if (images[0]) common["img"] = images[0].src;

  const tables = [...window.document.querySelectorAll("table")];
  const models = tables.flatMap(readModels).map((model) => ({ ...common, ...model }));
  window.close();
  return models;
}

const CrawlInfo: APIWebsiteInfo<Record<string, string>, Record<string, string>> = {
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
    const products: Product[] = await response.json();
    const raw = Array.isArray(products) ? products.flatMap(readProduct) : [];
    if (!Array.isArray(products) || (products.length > 0 && raw.length === 0)) {
      throw new Error(`There's possibly a change in the API ${url.href}`);
    }

    const next = this.path!(info.product, Number(url.searchParams.get("page")) + 1);
    return { raw, next: products.length === PAGE_SIZE && next ? [next] : [] };
  },
};

export default CrawlInfo;
