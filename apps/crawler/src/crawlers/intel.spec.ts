import { Products } from "@pc-builder/shared";

import intel from "./parts/intel";

type Extracted = {
  raw: { url: string; document: Document }[];
  next: { request: { url: URL }; product: Products }[];
};

const search = (page: number) => (intel.path!(Products.CPU, page)!.request as { url: URL }).url;
const extract = (body: string, url: URL) =>
  intel.extract(new Response(body), {
    product: Products.CPU,
    request: { url },
  } as never) as Promise<Extracted>;
const links = async (body: string, url: URL) =>
  (await extract(body, url)).next.map(({ request }) => request.url.href);

const list = (...paths: string[]) =>
  `<div class="product-list"><a href="/content/www/us/en/ark.html">Home</a><table id="product-table"><tbody>${paths
    .map(
      (path) =>
        `<tr class="blank-table-row"><td class="ark-product-name component"><label></label><a href="${path}">Intel®</a></td><td>Q1'26</td></tr>`
    )
    .join("")}</tbody></table></div>`;

const path = "/content/www/us/en/products/sku/52231/intel-core-i72620m-processor/";
const url = new URL(`https://www.intel.com${path}specifications.html`);

const row = (key: string, value: string) => `<tr>
  <th scope="row" class="key"><div class="row-key">
    ${key}
    <button class="info-icon" aria-label="About">?</button>
  </div></th>
  <td class="value"><div class="row-value">
    ${value}
    <button class="copy-icon" type="button">Copy</button>
  </div></td></tr>`;
const product = (...rows: string[]) =>
  `<h1 class="cmp-teaser__title">Intel® Core™ i7-2620M  Processor<span class="cmp-teaser__description">Specifications</span></h1>
  <table><tr><td>Ordering</td></tr></table><table>${rows.join("")}</table>`;

describe("Intel crawler", () => {
  it("only has pages for the processors", () => {
    expect(Object.values(Products).filter((name) => intel.path!(name, 1))).toEqual([Products.CPU]);
    expect(search(3).origin).toBe("https://www.intel.com");
    expect(search(3).searchParams.get("productType")).toBe("873");
    expect(search(3).searchParams.get("pageNo")).toBe("3");
  });

  it("goes from the list to the products and the next page", async () => {
    const other = "/content/www/us/en/products/sku/236773/intel-core-i9-processor-14900k/";
    const body = list(`${path}specifications.html`, `${other}specifications.html`);
    expect((await extract(body, search(1))).raw).toEqual([]);
    expect(await links(body, search(1))).toEqual([
      url.href,
      `https://www.intel.com${other}specifications.html`,
      search(2).href,
    ]);
  });

  it("gives a product the same address however the list writes it", async () => {
    const written = [`${path}specifications.html?wapkw=i7#specs`, `https://ark.intel.com${path}`];
    const [first, second] = await links(list(...written), search(1));
    expect([first, second]).toEqual([url.href, url.href]);
  });

  it("stops at the empty page after the last one", async () => {
    expect(await extract(list(), search(60))).toEqual({ raw: [], next: [] });
  });

  it("fails when the first page is empty", async () => {
    await expect(extract(list(), search(1))).rejects.toThrow("Cannot find any processor");
  });

  it("fails on a page that is not a list, such as the home page", async () => {
    const home = '<a href="/content/www/us/en/ark/products/series/241071/x.html">Core</a>';
    await expect(extract(home, search(1))).rejects.toThrow("Cannot find the list");
    await expect(extract(home, search(2))).rejects.toThrow("Cannot find the list");
  });

  it("fails when the links of the list have changed", async () => {
    await expect(extract(list("/products/52231.html"), search(2))).rejects.toThrow("52231");
  });

  it("reads the specification, without the buttons", async () => {
    const body = product(
      row("Code Name", '<a href="/ark/codename">Products formerly Sandy Bridge</a>'),
      row("Sockets Supported", "FCBGA1023, PPGA988"),
      row("ECC Memory Supported\n   ‡", "No")
    );
    const { raw, next } = await extract(body, url);
    expect(next).toEqual([]);
    expect(raw).toHaveLength(1);
    expect(await intel.parse!(raw[0], {} as never)).toEqual({
      url: url.href,
      Model: "Intel® Core™ i7-2620M Processor",
      "Code Name": "Products formerly Sandy Bridge",
      "Sockets Supported": "FCBGA1023, PPGA988",
      "ECC Memory Supported ‡": "No",
    });
  });

  it("reads the specification of a page in the older layout", async () => {
    const cell = (key: string, value: string) => `<div class="row tech-section-row">
      <div class="tech-label"><span>${key}</span> <button type="button">?</button></div>
      <div class="tech-data"><span>${value}</span></div></div>`;
    const body = `<div class="product-details"><h2 class="h3 headline">
        Intel® Core™ Ultra 5  Processor 245KF</h2><h4 class="subtitle">24M Cache</h4></div>
      <h3>CPU Specifications</h3>${cell("Total Cores", "14")}${cell("Cache", "24 MB Intel® Smart Cache")}`;

    const { raw } = await extract(body, url);
    expect(await intel.parse!(raw[0], {} as never)).toEqual({
      url: url.href,
      Model: "Intel® Core™ Ultra 5 Processor 245KF",
      "Total Cores": "14",
      Cache: "24 MB Intel® Smart Cache",
    });
  });

  it("fails on a product page without its name or its specification", async () => {
    await expect(extract(product(), url)).rejects.toThrow(url.href);
    await expect(extract(row("Cache", "4 MB"), url)).rejects.toThrow(url.href);
  });
});
