import { Products } from "../types/Enum";
import { RequestObject } from "../types/interface";
import lianli from "./parts/lianli";

const page = (product: Products, number = 1) => lianli.path!(product, number)!;
const answer = (body: unknown) => new Response(JSON.stringify(body));

const FAN = {
  name: "UNI FAN CL FLEX",
  permalink: "https://lian-li.com/product/uni-fan-cl-flex/",
  images: [{ src: "https://lian-li.com/1.png" }],
  description: `<p>Text</p><table>
    <tr><td>PRODUCT NAME</td><td colspan="4">UNI FAN CL FLEX 120</td></tr>
    <tr><td>MODEL</td><td>12CL1F1B</td><td>12CL1F1W</td><td>12CL1F3B</td><td>12CL1F3W</td></tr>
    <tr><td>FAN QUANTITY</td><td colspan="2">1</td><td colspan="2">3</td></tr>
    <tr><td rowspan="2">WARRANTY</td><td colspan="4">Fan &#8211; 3 year<br>
      Receiver</td></tr>
    <tr><td colspan="4">2 years</td></tr></table>`,
};

describe("Lian Li", () => {
  it("asks the API for the category of each product", () => {
    const { url } = page(Products.CASE).request as RequestObject;
    expect(url.pathname).toBe("/wp-json/wc/store/v1/products");
    expect(url.searchParams.get("category")).toBe("155");
    expect(lianli.path!(Products.CPU, 1)).toBeNull();
  });

  it("gives a record for each model of the tables", async () => {
    const { raw, next } = await lianli.extract(answer([FAN]), page(Products.FAN));
    expect(next).toEqual([]);
    expect(raw).toHaveLength(4);
    expect(raw[2]).toEqual({
      url: FAN.permalink,
      img: FAN.images[0].src,
      Product: "UNI FAN CL FLEX",
      "PRODUCT NAME": "UNI FAN CL FLEX 120",
      MODEL: "12CL1F3B",
      "FAN QUANTITY": "3",
      WARRANTY: "Fan – 3 year\nReceiver",
    });
  });

  it("leaves out the titles over the whole table, and the line breaks of the names", async () => {
    const description = `${FAN.description}<table>
      <tr><td colspan="2">MODEL</td></tr><tr><td colspan="2">12CL1F1B</td></tr></table>
      <table><tr><td colspan="2">FANS</td></tr><tr><td>FAN<br>SPEED</td><td>2000</td></tr></table>`;
    const { raw } = await lianli.extract(answer([{ ...FAN, description }]), page(Products.FAN));
    expect(raw).toHaveLength(5);
    expect(raw[4]).toMatchObject({ "FAN SPEED": "2000" });
    expect(raw[4]).not.toHaveProperty("FANS");
  });

  it("tells when the API or the tables changed", async () => {
    const info = page(Products.FAN);
    await expect(lianli.extract(answer({ code: "x" }), info)).rejects.toThrow("possibly a change");
    const empty = answer([{ ...FAN, description: "<p>Text</p>" }]);
    await expect(lianli.extract(empty, info)).rejects.toThrow("possibly a change");
  });
});
