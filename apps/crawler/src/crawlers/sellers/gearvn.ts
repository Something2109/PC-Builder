import { Products } from "../../types/Enum";
import { APIWebsiteInfo } from "../../types/interface";
import { RetailProductSchema, RetailProductType } from "../../types/retailer/Product";

const domain = "https://gearvn.com";
const mapping: { [key in Products]?: string } = {
  [Products.CPU]: "cpu-bo-vi-xu-ly",
  [Products.GRAPHIC_CARD]: "vga-card-man-hinh",
  [Products.MAIN]: "mainboard-bo-mach-chu",
  [Products.RAM]: "ram-pc",
  [Products.SSD]: "ssd-o-cung-the-ran",
  [Products.HDD]: "hdd-o-cung-pc",
  [Products.PSU]: "psu-nguon-may-tinh",
  [Products.CASE]: "case-thung-may-tinh",
  [Products.COOLER]: "tan-nhiet-khi",
  [Products.AIO]: "tan-nhiet-nuoc",
  [Products.FAN]: "fan-rgb-tan-nhiet-pc",
};

type GearvnProduct = {
  name: string;
  slug: string;
  imageUrl?: string | null;
  price?: number | null;
  inStock: boolean;
};

/** The data Next.js sends with the page, which is cut in pieces. */
function readPageData(html: string): string {
  const pieces = html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g);
  return [...pieces].map(([, piece]) => JSON.parse(piece)).join("");
}

const CrawlInfo: APIWebsiteInfo<GearvnProduct, RetailProductType> = {
  domain,

  path(product: Products, page = 1) {
    if (mapping[product]) {
      const url = new URL(`${domain}/collections/${mapping[product]}`);
      url.searchParams.set("page", page.toString());

      return { request: url, product };
    }
    return null;
  },

  async extract(response, info) {
    const [, products, pagination] =
      readPageData(await response.text()).match(
        /"products":(\[.*?\]),"pagination":(\{[^{}]*\})/s
      ) ?? [];

    if (!products) throw new Error(`There's possibly a change in the pages of ${domain}`);

    const { page, total_pages: pages } = JSON.parse(pagination);
    return {
      raw: JSON.parse(products),
      next: page < pages ? [this.path!(info.product, page + 1)!] : [],
    };
  },

  async parse(raw) {
    return RetailProductSchema.parse({
      name: raw.name,
      price: raw.price ?? 0,
      link: `${domain}/products/${raw.slug}`,
      img: raw.imageUrl ?? undefined,
      availability: raw.inStock,
    });
  },
};

export default CrawlInfo;
