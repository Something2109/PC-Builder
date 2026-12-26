import { Products } from "@pc-builder/shared";

import gigabyte from "./parts/gigabyte";

type Request = { url: URL; method?: string; headers?: Record<string, string>; body?: string };
type Next = { request: Request; product: Products };
type Extracted = { raw: unknown[]; next: Next[] };

const listRequest = (page: number, product = Products.GRAPHIC_CARD) =>
  gigabyte.path!(product, page)!.request as Request;

const extract = (body: string, request: Request, product = Products.GRAPHIC_CARD) =>
  gigabyte.extract(new Response(body), { product, request } as never) as Promise<Extracted>;

const item = (href: string, name: string, image = "//static.gigabyte.com/Image/1/png/300") => `
  <div class="product_list_box  ">
    <a class="product_list_box_info_ImageLink" href="${href}">
      <picture class="js-rwdWebp_Item-Image css-Item-ImagePicture">
        <source data-srcset=//static.gigabyte.com/Image/1/webp/300 type="image/webp"/>
        <img class="HotProductImage" data-src=${image}  >
      </picture>
    </a>
    <a href="${href}">
      <span class="product_info_Name">
        ${name}
      </span>
    </a>
    <div class="WTB_button js-globalBuyPopUp-Button" data-ProductId="10248"></div>
  </div>`;

const card = item("/Graphics-Card/GV-N3080EAGLE-10GD-rev-20", "GeForce RTX™ 3080 EAGLE (rev. 2.0)");

const list = (total: number, items = [card]) =>
  `${items.join("")}<input type="hidden" id="TotalDataCount" name="totalDataCount" value="${total}">`;

const detailRequest = async () => (await extract(list(1), listRequest(1))).next[0].request;

const rows = `
  <ul class="spec-item-list"><li class="spec-title"><div>Card size</div></li><li class="spec-desc"><div>L=281 W=118 H=40 mm</div></li></ul>
  <ul class="spec-item-list"><li class="spec-title"><div>Radiator &amp; Block</div></li><li class="spec-desc"><div>DisplayPort 2.1a *2<br>
HDMI 2.1b *2</div></li></ul>`;

/** The specifications are twice in the page: for the phones and for the computers. */
const page = (content = rows) => `
  <h1 class="model-base-info-title">GeForce RTX™ 3080 EAGLE (Rev. 2.0)</h1>
  <div class="mobile-content-spec-list"><!--[-->${content}</div>
  <div class="desktop-content-spec-list"><!--[-->${content}</div>`;

const parse = async (body: string) => {
  const request = await detailRequest();
  const { raw, next } = await extract(body, request);
  expect(raw).toHaveLength(1);
  expect(next).toEqual([]);
  return gigabyte.parse!(raw[0], { product: Products.GRAPHIC_CARD, request } as never);
};

describe("Gigabyte crawler", () => {
  it("waits between the requests", () => {
    expect(gigabyte.delayMs).toBe(5000);
  });

  it("asks for the list the way the website does", () => {
    const { url, method, headers, body } = listRequest(2);
    expect(url.href).toBe("https://www.gigabyte.com/Ajax/Product/GetConsumerListPageInfo");
    expect(method).toBe("POST");
    expect(headers).toEqual({ "Content-Type": "application/x-www-form-urlencoded" });
    expect(Object.fromEntries(new URLSearchParams(body))).toEqual({
      ClassKey: "3",
      PageSize: "500",
      PageNumber: "2",
    });
  });

  it("has a different text body for every page, so that none is dropped as a duplicate", () => {
    expect(typeof listRequest(1).body).toBe("string");
    expect(listRequest(1).body).not.toBe(listRequest(2).body);
  });

  it("goes from the list to the specification pages", async () => {
    const { raw, next } = await extract(list(1), listRequest(1));
    expect(raw).toEqual([]);
    expect(next).toHaveLength(1);
    expect(next[0].product).toBe(Products.GRAPHIC_CARD);

    const { url } = next[0].request;
    expect(url.origin + url.pathname).toBe(
      "https://www.gigabyte.com/Graphics-Card/GV-N3080EAGLE-10GD-rev-20/sp"
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      img: "https://static.gigabyte.com/Image/1/png/300",
      model: "GeForce RTX™ 3080 EAGLE (rev. 2.0)",
    });
  });

  it("goes on to the next page of the list until the last", async () => {
    const nextPage = async (page: number, total: number) =>
      (await extract(list(total), listRequest(page))).next
        .filter(({ request }) => request.body)
        .map(({ request }) => new URLSearchParams(request.body).get("PageNumber"));
    expect(await nextPage(1, 1113)).toEqual(["2"]);
    expect(await nextPage(2, 1113)).toEqual(["3"]);
    expect(await nextPage(3, 1113)).toEqual([]);
    expect(await nextPage(1, 501)).toEqual(["2"]);
    expect(await nextPage(1, 500)).toEqual([]);
    expect(await nextPage(1, 72)).toEqual([]);
  });

  it("fails when the list has no product or no total", async () => {
    await expect(extract(list(0, []), listRequest(1))).rejects.toThrow("change");
    await expect(extract(list(648, []), listRequest(3))).rejects.toThrow("change");
    await expect(extract(card, listRequest(1))).rejects.toThrow("change");
  });

  it("reads the specifications with the name, link and image of the list", async () => {
    expect(await parse(page())).toEqual({
      url: "https://www.gigabyte.com/Graphics-Card/GV-N3080EAGLE-10GD-rev-20",
      img: "https://static.gigabyte.com/Image/1/png/300",
      Model: "GeForce RTX™ 3080 EAGLE (rev. 2.0)",
      "Card size": "L=281 W=118 H=40 mm",
      "Radiator & Block": "DisplayPort 2.1a *2<br>\nHDMI 2.1b *2",
    });
  });

  it("reads a page given by its address alone, without the list", async () => {
    const request = "https://www.gigabyte.com/Graphics-Card/GV-N3080EAGLE-10GD-rev-20/sp";
    const { raw } = await extract(page(), request as never);
    expect(await gigabyte.parse!(raw[0], { request } as never)).toEqual({
      url: "https://www.gigabyte.com/Graphics-Card/GV-N3080EAGLE-10GD-rev-20",
      Model: "GeForce RTX™ 3080 EAGLE (Rev. 2.0)",
      "Card size": "L=281 W=118 H=40 mm",
      "Radiator & Block": "DisplayPort 2.1a *2<br>\nHDMI 2.1b *2",
    });
  });

  it("prefers the model of the specifications, a part number on the power supplies", async () => {
    const model = `<ul class="spec-item-list"><li class="spec-title"><div>Model</div></li><li class="spec-desc"><div>GP-UD850GM PG5W</div></li></ul>`;
    expect(await parse(page(model))).toMatchObject({ Model: "GP-UD850GM PG5W" });
  });

  it("fails when the page has no specifications", async () => {
    const request = await detailRequest();
    await expect(extract("<h1>Overview</h1>", request)).rejects.toThrow("change");
    await expect(extract(page(""), request)).rejects.toThrow("change");
  });
});
