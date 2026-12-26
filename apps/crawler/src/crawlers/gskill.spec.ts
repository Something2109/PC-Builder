import { Products } from "@pc-builder/shared";

import gskill from "./parts/gskill";

type Request = { url: URL; body?: string };
type Extracted = { raw: Element[]; next: { request: Request; product: Products }[] };

const listRequest = (page: number, product = Products.RAM) =>
  gskill.path!(product, page)!.request as Request;

const extract = (body: string, request: Request, product = Products.RAM) =>
  gskill.extract(new Response(body), { product, request } as never) as Promise<Extracted>;

const item = (path: string) =>
  `<div class="list"><a class="item" href="${path}"><div class="block-img"><img src="/a.png"></div></a></div>`;
/** The links to the pages are those of the site on 2026-12-27: it leaves out those in between. */
const list = (last: number, items = [item("/product/165/374/1/F5-A")]) =>
  JSON.stringify({
    Func: "asfirstGetProduct",
    num: last * 9,
    page:
      last > 1
        ? `<a class="num is-active">1</a><a href="/products/2/165/Memory" class="num">2</a>` +
          `<a href="/products/${last}/165/Memory" class="num">${last}</a>` +
          `<a href="/products/11/165/Memory"><i class="iconM-fast-fw"></i></a>`
        : "",
    html: items.join(""),
  });

describe("G.Skill crawler", () => {
  it("asks for the list the way the website does", () => {
    const { url, body } = listRequest(2);
    expect(url.href).toBe("https://www.gskill.com/ajax.php");
    expect(Object.fromEntries(new URLSearchParams(body))).toEqual({
      Func: "asfirstGetProduct",
      Val: "165|||2",
    });
  });

  it("has a different text body for every page, so that none is dropped as a duplicate", () => {
    expect(typeof listRequest(1).body).toBe("string");
    expect(listRequest(1).body).not.toBe(listRequest(2).body);
  });

  it("goes from the list to the specifications", async () => {
    const { raw, next } = await extract(list(1), listRequest(1));
    expect(raw).toEqual([]);
    expect(next.map(({ request }) => request.url.href)).toEqual([
      "https://www.gskill.com/specification/165/374/1/F5-A-Specification" +
        "?originalUrl=https%3A%2F%2Fwww.gskill.com%2Fproduct%2F165%2F374%2F1%2FF5-A" +
        "&img=https%3A%2F%2Fwww.gskill.com%2Fa.png",
    ]);
  });

  it("goes on to the next page of the list until the last", async () => {
    const nextPage = async (page: number, last: number) =>
      (await extract(list(last), listRequest(page))).next
        .filter(({ request }) => request.body)
        .map(({ request }) => new URLSearchParams(request.body).get("Val"));
    expect(await nextPage(1, 232)).toEqual(["165|||2"]);
    expect(await nextPage(231, 232)).toEqual(["165|||232"]);
    expect(await nextPage(232, 232)).toEqual([]);
    expect(await nextPage(1, 1)).toEqual([]);
  });

  it("fails when the answer has no list", async () => {
    await expect(extract('{"Func":"firstGetProduct"}', listRequest(1))).rejects.toThrow("change");
  });
});
