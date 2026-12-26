import { Products } from "@pc-builder/shared";

import lexar from "./parts/lexar";

type Extracted = {
  raw: never[];
  next: { request: { url: URL; body?: string }; product: Products }[];
};

const extract = (body: string, request: object, product = Products.SSD) =>
  lexar.extract(new Response(body), { product, request } as never) as Promise<Extracted>;

const listRequest = (page: number) =>
  lexar.path!(Products.SSD, page)!.request as { url: URL; body: string };
const list = (total: number, codes: string[]) =>
  JSON.stringify({
    code: "100000",
    data: { total, data: codes.map((productCode) => ({ productCode })) },
  });

const url = "https://www.lexar.com/global/products/Lexar-NQ710-NVMe-PCIe-4-0-SSD/";
const page = (description: string, product = {}) => {
  const data = { "@type": "Product", name: "Lexar NQ710", description, url, image: "a.png" };
  return `<html><head><script data-n-head="ssr" type="application/ld+json">${JSON.stringify({
    ...data,
    ...product,
  })}</script><script data-n-head="ssr" type="application/ld+json">{"@type":"Organization","name":"Lexar"}</script></head></html>`;
};
const read = async (html: string) => {
  const { raw } = await extract(html, { url: new URL(url) });
  expect(raw).toHaveLength(1);
  return lexar.parse!(raw[0], {} as never);
};

describe("lexar", () => {
  it("only has pages for the drives and the memory", () => {
    const products = Object.values(Products).filter((product) => lexar.path!(product, 1));
    expect(new Set(products)).toEqual(new Set([Products.RAM, Products.SSD]));
    expect(JSON.parse(listRequest(2).body)).toMatchObject({ categoryCode: "SSD", pageIndex: 2 });
  });

  it("goes from the list to the products", async () => {
    const codes = ["Lexar-NQ710-NVMe-PCIe-4-0-SSD", "Lexar-NQ100-2-5”-SATA-III-6Gb-s-SSD"];
    const { raw, next } = await extract(list(2, codes), listRequest(1));
    expect(raw).toEqual([]);
    expect(next.map(({ request }) => request.url.href)).toEqual([
      url,
      "https://www.lexar.com/global/products/Lexar-NQ100-2-5%E2%80%9D-SATA-III-6Gb-s-SSD/",
    ]);
  });

  it("goes on to the next page of the list until the last", async () => {
    const pages = async (page: number) =>
      (await extract(list(101, ["a"]), listRequest(page))).next
        .filter(({ request }) => request.body)
        .map(({ request }) => JSON.parse(request.body!).pageIndex);
    expect(await pages(1)).toEqual([2]);
    expect(await pages(2)).toEqual([]);
  });

  it("fails when the list is refused or empty", async () => {
    await expect(extract('{"code":"500","msg":"error"}', listRequest(1))).rejects.toThrow("list");
    await expect(extract(list(0, []), listRequest(1))).rejects.toThrow("list");
  });

  it("reads the specification of a product, without the footnotes", async () => {
    const description =
      "Capacities: 500GB/1TB/2TB; Form Factor: M.2 2280; Interface: PCIe Gen4x4 ; Speed: 500GB: sequential read up to 4400MB/s, write up to 1700MB/s<sup>1</sup><br> 1TB: sequential read up to 5000MB/s, write up to 3300MB/s <sup>1</sup><br>2TB: sequential read up to 5000MB/s, write up to 4000MB/s<sup>¹</sup> ; Standard: AMD EXPO<sup>TM</sup>; Dimension \n(L x W x H): 80 x 22 x 2.45 mm; TBW: 500GB:170TBW, 1TB:340TBW, 2TB:680TBW; MTBF: 1,500,000 Hours;";
    const image = "https://www-oss.lexar.com/uploads/product_images/NQ710_slider_2TB_1.png";
    expect(await read(page(description, { name: "Lexar NQ710 NVMe PCIe 4.0 SSD", image }))).toEqual(
      {
        url,
        img: image,
        name: "Lexar NQ710 NVMe PCIe 4.0 SSD",
        Capacities: "500GB/1TB/2TB",
        "Form Factor": "M.2 2280",
        Interface: "PCIe Gen4x4",
        Speed:
          "500GB: sequential read up to 4400MB/s, write up to 1700MB/s<br> 1TB: sequential read up to 5000MB/s, write up to 3300MB/s <br>2TB: sequential read up to 5000MB/s, write up to 4000MB/s",
        Standard: "AMD EXPO<sup>TM</sup>",
        "Dimension (L x W x H)": "80 x 22 x 2.45 mm",
        TBW: "500GB:170TBW, 1TB:340TBW, 2TB:680TBW",
        MTBF: "1,500,000 Hours",
      }
    );
  });

  it("keeps the semicolons inside a value", async () => {
    const latency =
      "6000MT/s: CL26-36-36-68 /1.45V; CL28-36-36-68 /1.4V<br> 6400MT/s: CL28-38-38-76";
    expect(await read(page(`CAS Latency & Voltage: ${latency}; Weight: 66g;`))).toMatchObject({
      "CAS Latency & Voltage": latency,
      Weight: "66g",
    });
  });

  it("reads a name followed by a semicolon instead of a colon", async () => {
    const description =
      "Warranty: Five-year; TBW;1TB: 1000TBW, 2TB: 1500TBW; MTBF: 1,500,000 Hours;";
    expect(await read(page(description))).toMatchObject({
      Warranty: "Five-year",
      TBW: "1TB: 1000TBW, 2TB: 1500TBW",
    });
  });

  it("fails on a page without a specification", async () => {
    const request = { url: new URL(url) };
    await expect(extract("<html></html>", request)).rejects.toThrow(url);
    await expect(extract(page(""), request)).rejects.toThrow(url);
  });
});
