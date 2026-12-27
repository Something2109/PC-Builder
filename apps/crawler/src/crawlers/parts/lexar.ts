import { Products } from "../../types/Enum";
import { APIWebsiteInfo, RequestObject, RequestOptions } from "../../types/interface";

const domain = "https://www.lexar.com";
/** The request the pages of `/global/products/` load their list with. */
const listUrl = `${domain}/api/product/list`;
const PAGE_SIZE = 100;

/** The categories of the website. It lists every product when it does not know the category. */
const mapping: { [key in Products]?: string } = {
  [Products.RAM]: "Memory",
  [Products.SSD]: "SSD",
};

type ProductList = {
  code: string;
  data?: { total: number; data?: { productCode: string }[] };
};

/** The `application/ld+json` data of a product page. */
type ProductData = { name: string; description: string; url: string; image?: string };

function path(product: Products, page = 1): RequestOptions | null {
  const categoryCode = mapping[product];
  if (!categoryCode) return null;

  return {
    request: {
      url: new URL(listUrl),
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        language: "en_WW",
      },
      body: JSON.stringify({ categoryCode, pageIndex: page, pageSize: PAGE_SIZE }),
    },
    product,
  };
}

function readProduct(html: string): ProductData | undefined {
  return [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)]
    .map(([, json]) => JSON.parse(json))
    .find((data) => data["@type"] === "Product");
}

/**
 * Read `Name: value; Name: value;`. A value can have semicolons too: what follows one is a new
 * name only when it has no digit, unlike `CL26-36-36-68 /1.45V; CL28-36-36-68 /1.4V`.
 */
function readSpecification(description: string): Record<string, string> {
  const result: Record<string, string> = {};
  let name: string | undefined;

  for (const piece of description.replace(/<sup>[\d\s,¹²³]*<\/sup>/g, "").split(";")) {
    // One page has `TBW;1TB: 1000TBW`, so a name can also be alone
    const match = piece.match(/^\s*([a-z][^:<\d]*)(?::([\s\S]*))?$/i);
    if (match) {
      name = match[1].replace(/\s+/g, " ").trim();
      result[name] = (match[2] ?? "").trim();
    } else if (name && piece.trim()) {
      result[name] = result[name] ? `${result[name]};${piece.trimEnd()}` : piece.trim();
    }
  }

  return result;
}

const CrawlInfo: APIWebsiteInfo<ProductData, Record<string, string>> = {
  domain,

  path,

  async extract(response, info) {
    const { url, body } = info.request as RequestObject;

    if (url.toString() === listUrl) {
      const { code, data }: ProductList = await response.json();
      if (!data?.data?.length) {
        throw new Error(`Cannot find any product in the list ${listUrl} (code ${code}): ${body}`);
      }

      const next: RequestOptions[] = data.data.map(({ productCode }) => {
        const url = new URL(`${domain}/global/products/${productCode}/`);
        return { request: { url }, product: info.product, productUrl: url };
      });
      const page: number = JSON.parse(body as string).pageIndex;
      if (page * PAGE_SIZE < data.total) next.push(path(info.product, page + 1)!);

      return { raw: [], next };
    }

    const product = readProduct(await response.text());
    if (!product?.description) throw new Error(`Cannot find the specification in ${url}`);

    return { raw: [product], next: [] };
  },

  async parse({ name, description, url, image }) {
    return {
      url: new URL(url).href,
      ...(image && { img: image }),
      name,
      ...readSpecification(description),
    };
  },
};

export default CrawlInfo;
