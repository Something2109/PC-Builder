import { Products } from "../types/Enum";
import { RequestObject } from "../types/interface";
import thermalright from "./parts/thermalright";

const answer = (body: unknown) => new Response(JSON.stringify(body));
const page = (product: Products, number = 1) => thermalright.path!(product, number)!;
const query = (info: { request: unknown }) => (info.request as RequestObject).url.searchParams;

const COOLER = {
  name: "Phantom Spirit 140 Digital WHITE &#8211; X",
  permalink: "https://www.thermalright.com/product/phantom-spirit-140-digital-white/",
  short_description: "<p>Intel：LGA115X/1200/1700/1851<br>\nAMD：AM4/AM5</p>",
  description:
    "<p>Technical Spec :</p>\n<p>Heatsink Specifications:<br>\nDimension：L153 mm x W140 mm x H166 mm<br>\nWarranty：6 Years</p>\n" +
    "<p>TL-N12W-R9 FAN Spec：<br>\nDimension：L120 mm x W120 mm x H25 mm<br>\nBearing Type : Dual Ball Bearing</p>\n" +
    "<p>TL-N14DW-R7：<br>\nDimension：L140 mm x W140 mm x H27 mm</p>",
  images: [{ src: "https://www.thermalright.com/wp-content/uploads/1.png" }],
  categories: [{ slug: "dual-towers" }, { slug: "phantom-spirit" }],
  attributes: [{ name: "Fan LED", terms: [{ name: "Non-LED" }] }],
};

describe("Thermalright", () => {
  it("asks the API for each product, the discontinued ones too", () => {
    expect((page(Products.COOLER).request as RequestObject).url.pathname).toBe(
      "/wp-json/wc/store/v1/products"
    );
    expect(query(page(Products.COOLER)).get("category")).toBe("16,69");
    expect(thermalright.path!(Products.CPU, 1)).toBeNull();
  });

  it("asks for another page after a full one", async () => {
    const info = page(Products.FAN);
    const full = await thermalright.extract(answer(Array(100).fill(COOLER)), info);
    expect(full.raw).toHaveLength(100);
    expect(full.next.map((next) => query(next).get("page"))).toEqual(["2"]);

    const last = await thermalright.extract(answer([COOLER]), page(Products.FAN, 2));
    expect(last.next).toEqual([]);
  });

  it("tells when the API changed", async () => {
    await expect(
      thermalright.extract(answer({ code: "rest_no_route" }), page(Products.FAN))
    ).rejects.toThrow("possibly a change");
  });

  it("keeps the values of each fan apart from those of the cooler", async () => {
    await expect(thermalright.parse!(COOLER, page(Products.COOLER))).resolves.toEqual({
      url: COOLER.permalink,
      img: COOLER.images[0].src,
      Model: "Phantom Spirit 140 Digital WHITE – X",
      Category: "dual-towers, phantom-spirit",
      Intel: "LGA115X/1200/1700/1851",
      AMD: "AM4/AM5",
      Dimension: "L153 mm x W140 mm x H166 mm",
      Warranty: "6 Years",
      Fan: "TL-N12W-R9",
      "Fan - Dimension": "L120 mm x W120 mm x H25 mm",
      "Fan - Bearing Type": "Dual Ball Bearing",
      "Fan 2": "TL-N14DW-R7",
      "Fan 2 - Dimension": "L140 mm x W140 mm x H27 mm",
      "Filter Fan LED": "Non-LED",
    });
  });
});
