import { Products } from "@pc-builder/shared";

import jonsbo from "./parts/jonsbo";

type Page = { url: string; document: Document };
type Extracted = { raw: Page[]; next: { request: { url: URL }; product: Products }[] };

const listUrl = (product: Products) => (jonsbo.path!(product, 1)?.request as { url: URL })?.url;
const info = (url: string | URL, product = Products.CASE) =>
  ({ product, request: { url: new URL(url) } }) as never;
const extract = (body: string, url: string | URL) =>
  jonsbo.extract(new Response(body), info(url)) as Promise<Extracted>;

const item = (name: string, text: string) => {
  const link = `<a href="https://www.jonsbo.com/en/products/${name}.html" title="">`;
  return `<li>${link}<img src="https://www.jonsbo.com/Upfiles/Prod_X/1.webp"/></a>
    <p>${link}${text}</a></p></li>`;
};
const list = (...items: string[]) =>
  `<a href="https://www.jonsbo.com/en/product/ComputerCase.html">Computer Case</a>
  <ul>${items.join("")}</ul>`;

const url = "https://www.jonsbo.com/en/products/D41MESHBlack.html";
/** The layout of the product pages on 2026-12-27. */
const page = (name: string, rows: string) => `
  <div class=jqzoom><img id=bigImg src="https://www.jonsbo.com/Upfiles/Prod_X/20231735071.webp"></div>
  <div class="showtop_r"><h2>${name}</h2></div>
  <div class="tablist block tablisttable_bg"><div class="tablisttable">${rows}</div></div>
  <div class="tablist"><p>Videos：D41</p></div>`;
const row = (...lines: string[]) =>
  `<table><tbody><tr><td><a></a>${lines
    .map((line) => `<p class="MsoNormal">\n<a></a><span>${line}</span>\n</p>`)
    .join("\n")}</td></tr></tbody></table>`;

async function read(name: string, ...rows: string[]) {
  const { raw } = await extract(page(name, rows.join("")), url);
  return jonsbo.parse!(raw[0], info(url));
}

describe("Jonsbo crawler", () => {
  it("has a list of its own for each product", () => {
    const products = Object.values(Products).filter((name) => listUrl(name));
    expect(products.sort()).toEqual(
      [Products.AIO, Products.CASE, Products.COOLER, Products.FAN].sort()
    );
    expect(new Set(products.map((name) => listUrl(name).href)).size).toBe(4);
    expect(listUrl(Products.CASE).href).toBe("https://www.jonsbo.com/en/product/ComputerCase.html");
  });

  it("goes from the list to the products and to the discontinued ones", async () => {
    const body = list(item("D41MESHBlack", "D41 MESH Black"), item("ZH120B(3in1", "ZH-120B"));
    const { raw, next } = await extract(body, listUrl(Products.CASE));
    expect(raw).toEqual([]);
    expect(next.map(({ request }) => request.url.href)).toEqual([
      url,
      "https://www.jonsbo.com/en/products/ZH120B(3in1.html",
      "https://www.jonsbo.com/en/product/EOLModel/ComputerCaseEOLModel.html",
    ]);
    expect(next.every(({ product }) => product === Products.CASE)).toBe(true);
  });

  it("stops after the discontinued products", async () => {
    const eol = "https://www.jonsbo.com/en/product/EOLModel/ComputerCaseEOLModel.html";
    const { next } = await extract(list(item("N1", "N1 Gray")), eol);
    expect(next.map(({ request }) => request.url.href)).toEqual([
      "https://www.jonsbo.com/en/products/N1.html",
    ]);
  });

  it("fails when a page has no list or no specification", async () => {
    await expect(extract(list(), listUrl(Products.CASE))).rejects.toThrow("possibly a change");
    await expect(extract("<h1>Welcome</h1>", url)).rejects.toThrow("possibly a change");
    await expect(extract(page("D41", row("")), url)).rejects.toThrow("possibly a change");
  });

  it("splits the lines and keeps the notes with the line above", async () => {
    const record = await read(
      "D41  MESH Black",
      row("Model：D41 MESH Black"),
      row(
        "",
        "Dimension: 205mm&nbsp;(W)&nbsp;*&nbsp;392mm(H)&nbsp;*440mm(D)&nbsp;(Vol:&nbsp;35.4L)&nbsp;&nbsp;&nbsp;",
        "&nbsp; &nbsp; &nbsp;*Depth&nbsp;does&nbsp;not&nbsp;include&nbsp;the&nbsp;PCI&nbsp;brackets",
        "&nbsp; &nbsp; 205mm&nbsp;(W)&nbsp;*&nbsp;407mm(H)&nbsp;*&nbsp;452mm(D)&nbsp;(overall&nbsp;size)"
      ),
      row("Audio &amp; Mic：<style>.a{color:red}</style>1", "Dimension：：1mm")
    );
    expect(record).toEqual({
      url,
      img: "https://www.jonsbo.com/Upfiles/Prod_X/20231735071.webp",
      Model: "D41 MESH Black",
      "Specification Model": "D41 MESH Black",
      Dimension:
        "205mm (W) * 392mm(H) *440mm(D) (Vol: 35.4L)\n" +
        "*Depth does not include the PCI brackets\n" +
        "205mm (W) * 407mm(H) * 452mm(D) (overall size)",
      "Audio & Mic": "1",
      "Dimension (2)": "1mm",
    });
  });

  it("joins the paragraphs shown on the same line", async () => {
    const record = await read(
      "CR-1000V3",
      `<table><tr><td>Connector：4PIN<p style="display:inline"> </p></td></tr><tr><td><a>Fan Speed：800-180</a><a> <p style="display:inline !important;">
        <span>0RPM(±10%)</span></p></a></td></tr></table>`
    );
    expect(record["Connector"]).toBe("4PIN");
    expect(record["Fan Speed"]).toBe("800-1800RPM(±10%)");
  });

  it("keeps the sides, drives and makers with their line", async () => {
    const gap = "&nbsp; &nbsp; &nbsp; &nbsp;";
    const record = await read(
      "Z20 Black",
      row("Drive Bay： 2.5〞SSD：up to 3", "3.5〞HDD：up to 1"),
      row(`FAN：Top: 2 x 120mm${gap}Rear: 1 x 120mm${gap}Bottom: 3 x 120mm`),
      row(`Rated Current：0.23A${gap}FAN 0.18A (MAX: 0.25A)`),
      row(`Scope of Application： INTEL: LGA 1700${gap}AMD: AM4/AM5`),
      row(
        "Dimension(w/o handle/feet)：370mm * 186mm* 295mm(depth/width/height)",
        "Dimension",
        "(with handle/feet)：382mm * 198mm* 335mm"
      )
    );
    expect(record).toMatchObject({
      "Drive Bay": "2.5〞SSD：up to 3\n3.5〞HDD：up to 1",
      FAN: "Top: 2 x 120mm\nRear: 1 x 120mm\nBottom: 3 x 120mm",
      "Rated Current": "0.23A\nFAN 0.18A (MAX: 0.25A)",
      "Scope of Application": "INTEL: LGA 1700\nAMD: AM4/AM5",
      "Dimension(w/o handle/feet)": "370mm * 186mm* 295mm(depth/width/height)",
      "Dimension (with handle/feet)": "382mm * 198mm* 335mm",
    });
  });

  it("numbers the second column of a page with two models", async () => {
    const gap = "&nbsp;".repeat(20);
    const record = await read(
      "ZC-360B/BR V2",
      row(`Model：ZC-360B V2${gap}Model：ZC-360BR V2`),
      row(`Speed： 700-2400rpm${gap}Speed： 700-1800rpm`),
      row("Screen：", "Screen size：11.2″")
    );
    expect(record).toMatchObject({
      Model: "ZC-360B/BR V2",
      "Specification Model": "ZC-360B V2",
      "Specification Model (2)": "ZC-360BR V2",
      Speed: "700-2400rpm",
      "Speed (2)": "700-1800rpm",
      "Screen size": "11.2″",
    });
    expect(record).not.toHaveProperty("Screen");
  });
});
