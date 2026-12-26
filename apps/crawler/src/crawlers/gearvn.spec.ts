import { Products } from "@pc-builder/shared";

import gearvn from "./sellers/gearvn";

const product = {
  name: 'CPU "Test" [Tray]',
  slug: "cpu-test",
  imageUrl: "https://cdn.example/cpu.png",
  price: 4790000,
  inStock: true,
  specHighlights: [{ key: "a", value: "AM5" }],
};

/** A page as Next.js sends it: the data is cut anywhere. */
const page = (products: unknown[], number: number) => {
  const pagination = { page: number, limit: 20, total: 21, total_pages: 2 };
  const data = `5:["$",{"products":${JSON.stringify(products)},"pagination":${JSON.stringify(pagination)},"x":[]}]`;
  return [data.slice(0, 40), data.slice(40)]
    .map((piece) => `<script>self.__next_f.push([1,${JSON.stringify(piece)}])</script>`)
    .join("");
};
const extract = (html: string) =>
  gearvn.extract(new Response(html), { product: Products.CPU } as never) as Promise<{
    raw: never[];
    next: { request: URL }[];
  }>;

describe("gearvn", () => {
  it("reads the products, and goes on to the last page", async () => {
    const { raw, next } = await extract(page([product, { ...product, price: null }], 1));

    expect(next.map(({ request }) => request.href)).toEqual([
      "https://gearvn.com/collections/cpu-bo-vi-xu-ly?page=2",
    ]);
    const parsed = await Promise.all(raw.map((item) => gearvn.parse!(item, {} as never)));
    expect(parsed).toEqual([
      {
        name: 'CPU "Test" [Tray]',
        price: 4790000,
        link: "https://gearvn.com/products/cpu-test",
        img: "https://cdn.example/cpu.png",
        availability: true,
      },
      expect.objectContaining({ price: 0 }),
    ]);

    expect((await extract(page([product], 2))).next).toEqual([]);
  });

  it("fails when the page has no products data", async () => {
    await expect(extract("<html></html>")).rejects.toThrow("change in the pages");
  });
});
