import { Products } from "@pc-builder/shared";

import { isAPIWebsiteInfo } from "../types/interface";
import deepcool from "./parts/deepcool";

type Request = { url: URL };
type Extracted = { raw: Document[]; next: { request: Request; product: Products }[] };

const listRequest = (product: Products) => deepcool.path!(product, 1)!.request as Request;
const extract = (body: string, request: Request, product: Products) =>
  deepcool.extract(new Response(body), { product, request } as never) as Promise<Extracted>;
const parse = (raw: Document, request: Request) => deepcool.parse!(raw, { request } as never);

/** A product of the list, with its other colors, as on the site on 2026-12-27. */
const card = (tags: string, path: string, colors: string[] = []) => `
  <div class="col-xs-6 col-sm-6 col-md-3 padding0 product-list ${tags} " style="display: block;">
    <div class="choosetitle"> AK620 </div>
    <a class="clickimglink" href="${path}"><img src="https://cdn.deepcool.com/01.png"></a>
    <a href="${path}" class="clicklmlink"><i>Learn More</i></a>
    <div class="choosecolor">${[path, ...colors]
      .map((link) => `<span data-link="${link}" data-title="AK620"></span>`)
      .join("")}</div>
  </div>`;

const AK620 = "/products/Cooling/cpuaircoolers/AK620-CPU-Cooler/2024/13067.shtml";
const AK620_WH = "/products/Cooling/cpuaircoolers/AK620-WH-CPU-Cooler/2024/14895.shtml";
const LE240 = "/products/Cooling/cpuliquidcoolers/LE240-LITE/2026/23744.shtml";
const FD12 = "/products/Cooling/fans/FD12-120mm-Fan/2024/18000.shtml";
const N8 = "/products/Cooling/laptopcoolers/2021/14291.shtml";

const coolers = `<html><a href="/antileak/2021/6228.shtml"></a><a href="${LE240}">Hot</a>
  ${card("LESERIES  RadiatorSize240MM FanSize120MM INTEL1700 AMDAM5 ARGB", LE240)}
  ${card("AKSERIES  FanSize120MM INTEL1851  AMDAM4", AK620, [AK620_WH])}
  ${card("FDSERIES RadiatorSize FanSize120MM", FD12)}
  ${card("FanCountDual", N8)}</html>`;

/** The page of the Deepcool PF400, shortened. */
const page = `<html><head><title>PF400 - DeepCool</title></head><body>
  <img src="https://cdn.deepcool.com/public/new/Design/Header/LOGO/logo_pc_BK.svg">
  <img src="https://cdn.deepcool.com/public/ProductFile/PF400/Gallery/110X110/01.jpg?q=90">
  <img src="https://cdn.deepcool.com/public/ProductFile/PF400/Gallery/800X800/01.jpg?auto=format,compress&amp;q=90">
  <div class="uniqueproductname">PF400</div>
  <div><div class="wiretext">EPS 12V Connector 8 (4+4)Pin x1</div><div class="wiretext"> X1</div></div>
  <div><div class="wiretext"> SATA x3 +<br> 4Pin Peripheral x1</div><div class="wiretext">X2</div></div>
  <table class="table product_design_font14"><tbody>
    <tr class="firstRow"><td>Product Dimensions</td><td>150×140×86mm (W x L x H)</td></tr>
    <tr><td> EAN P/N </td><td>6933412702177 R-PF400D-HA0B-AU<br>6933412702184 R-PF400D-HA0B-AR</td></tr>
  </tbody></table>
  <table class="table product_design_font14"><tbody>
    <tr><td>Product Dimensions</td><td>again</td></tr>
  </tbody></table></body></html>`;

const pageRequest = (path: string, tags = "") => ({
  url: new URL(`https://www.deepcool.com${path}${tags && `#${new URLSearchParams({ tags })}`}`),
});

describe("Deepcool crawler", () => {
  it("has a different address for every product, so that none is dropped as a duplicate", () => {
    expect(isAPIWebsiteInfo(deepcool)).toBe(true);
    const products = [Products.CASE, Products.PSU, Products.COOLER, Products.AIO, Products.FAN];
    const urls = products.map((product) => listRequest(product).url);
    expect(new Set(urls.map(({ href }) => href)).size).toBe(5);
    expect(urls.every(({ hash }) => hash === "")).toBe(true);
    expect(deepcool.path!(Products.RAM, 1)).toBeNull();
  });

  it.each([
    [Products.AIO, [LE240]],
    [Products.COOLER, [AK620, AK620_WH]],
    [Products.FAN, [FD12]],
  ])("only takes the %s out of the shared list, with every color", async (product, paths) => {
    const { raw, next } = await extract(coolers, listRequest(product), product);
    expect(raw).toEqual([]);
    expect(next.map(({ request }) => request.url.pathname)).toEqual(paths);
    expect(next.every((request) => request.product === product)).toBe(true);
  });

  it("hands the tags of the list to the page, which does not have them", async () => {
    const { next } = await extract(coolers, listRequest(Products.COOLER), Products.COOLER);
    const [document] = (await extract(page, next[1].request, Products.COOLER)).raw;
    expect(await parse(document, next[1].request)).toMatchObject({
      url: `https://www.deepcool.com${AK620_WH}`,
      Tags: "AKSERIES FanSize120MM INTEL1851 AMDAM4",
    });
  });

  it("fails when the list has no product of the kind", async () => {
    await expect(
      extract("<html></html>", listRequest(Products.CASE), Products.CASE)
    ).rejects.toThrow("There's possibly a change in the product list");
  });

  it("reads a product page", async () => {
    const request = pageRequest("/products/PowerSupplyUnits/powersupplyunits/2021/15142.shtml");
    const { raw, next } = await extract(page, request, Products.PSU);
    expect(next).toEqual([]);
    expect(raw).toHaveLength(1);
    expect(await parse(raw[0], request)).toEqual({
      url: "https://www.deepcool.com/products/PowerSupplyUnits/powersupplyunits/2021/15142.shtml",
      img: "https://cdn.deepcool.com/public/ProductFile/PF400/Gallery/800X800/01.jpg?auto=format,compress&q=90",
      Model: "PF400",
      "Product Dimensions": "150×140×86mm (W x L x H)",
      "EAN P/N": "6933412702177 R-PF400D-HA0B-AU<br>6933412702184 R-PF400D-HA0B-AR",
      Cables: "EPS 12V Connector 8 (4+4)Pin x1 | X1<br>SATA x3 + 4Pin Peripheral x1 | X2",
    });
  });

  it("reads the names written with invisible characters", async () => {
    const request = pageRequest(AK620);
    const text = page.replace(">PF400</div>", ">AG500\x7FBK\x7FARGB</div>");
    const { raw } = await extract(text, request, Products.COOLER);
    expect(await parse(raw[0], request)).toMatchObject({ Model: "AG500 BK ARGB" });
  });

  it("fails for a page without specification", async () => {
    await expect(
      extract("<html><title>Not found</title></html>", pageRequest(AK620), Products.COOLER)
    ).rejects.toThrow("There's possibly a change in the specification page");
  });
});
