import { Products } from "../types/Enum";
import asus from "./parts/asus";

/** Crawl one page: the class names are those of the site on 2026-12-26. */
async function crawl(address: string, html: string) {
  const url = new URL(address);
  url.searchParams.set("originalUrl", "https://www.asus.com/board/");
  const info = { request: { url }, product: Products.MAIN } as any;
  const { raw } = (await asus.extract(new Response(html), info)) as { raw: Element[] };
  return asus.parse!(raw[0], info);
}

describe("Asus crawler", () => {
  it("reads the specification table of asus.com", async () => {
    const css = "techSpec-vue-vue-type-style-index-0-lang-module";
    const html = `<div id="productTableBody" class="${css}__productTable___ezxmY">
      <div class="${css}__rowTable___qA7ns">
        <div class="${css}__rowTableTitle___2tqjO">&nbsp;</div>
        <div class="${css}__rowTableItemViewBox___v5ZCQ rowTableItemViewBox">PRIME Z390-A</div>
      </div>
      <div class="${css}__rowTable___qA7ns">
        <div class="${css}__rowTableItems___RrFQ1 ${css}__rowImage___y5K0n"><img src="a.png"></div>
      </div>
      <div class="${css}__rowTable___qA7ns ${css}__rowTableModel___qdj2S">
        <div class="rowTableTitle">Model</div>
        <div class="${css}__rowTableItemViewBox___v5ZCQ rowTableItemViewBox">PRIME Z390-A</div>
      </div>
      <div class="${css}__rowTable___qA7ns">
        <div class="rowTableTitle">Chipset</div>
        <div class="${css}__rowTableItemViewBox___v5ZCQ rowTableItemViewBox">Z390</div>
      </div>
    </div>`;

    expect(await crawl("https://www.asus.com/board/techspec", html)).toEqual({
      url: "https://www.asus.com/board/",
      img: "a.png",
      Model: "PRIME Z390-A",
      Chipset: "Z390",
    });
  });

  it("reads the specification of rog.asus.com", async () => {
    const css = "ProductSpecSingle";
    const html = `<div class="specContent ProductSpec__productSpecItemsContent__cSdVA">
      <p class="${css}__specProductName__bl-tB ${css}__mktName__vscgK">ROG STRIX X299-E</p>
      <div class="${css}__productSpecItemImage__dtblM"><img src="b.png"></div>
      <div class="rowDescription ${css}__productSpecItemRow__BKwUK">
        <h2 class="${css}__productSpecItemTitle__HKAZq">Chipset</h2>
        <div class="${css}__productSpecItemContent__oJI5w">X299</div>
      </div>
    </div>`;

    expect(await crawl("https://rog.asus.com/board/spec", html)).toEqual({
      url: "https://www.asus.com/board/",
      img: "b.png",
      Model: "ROG STRIX X299-E",
      Chipset: "X299",
    });
  });
});
