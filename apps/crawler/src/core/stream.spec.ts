import { Products } from "@pc-builder/shared";

import { HybridCrawlCache } from "../storage/cache";
import { KnownProducts } from "../storage/known";
import { APIWebsiteInfo } from "../types/interface";
import { CrawlStream } from "./stream";

/** Crawl a website where each page is a list of items, and give the results and the errors. */
async function crawl(pages: string[][]) {
  const info: APIWebsiteInfo<string> = {
    domain: "https://shop.example",
    delayMs: 0,
    path: (product, page = 1) => ({ request: `https://shop.example/?page=${page}`, product }),
    fetch: async ({ url }) => {
      const page = Number(new URL(url).searchParams.get("page"));
      return new Response(JSON.stringify(pages[page - 1] ?? []));
    },
    async extract(response, { data }) {
      const raw: string[] = await response.json();
      const page = Number(data.init.url.searchParams.get("page"));
      return { raw, next: raw.length ? [this.path!(Products.CPU, page + 1)!] : [] };
    },
  };
  const cache = new HybridCrawlCache();
  const stream = new CrawlStream(info, { cache });
  const items: unknown[] = [];
  const errors: string[] = [];
  stream.on("data", (item) => items.push(item));
  stream.monitorStream.on("data", (chunk) => chunk?.error && errors.push(chunk.error.message));

  const ended = new Promise((resolve, reject) => stream.once("end", resolve).once("error", reject));
  stream.end(info.path!(Products.CPU, 1));
  await ended;
  cache.dispose?.();
  return { count: items.length, errors };
}

describe("an empty page", () => {
  it("is an error when it is the first one: the website may have changed", async () => {
    const { count, errors } = await crawl([]);
    expect(count).toBe(0);
    expect(errors).toEqual([expect.stringContaining("Nothing found on the first page")]);
  });

  it("is only the end after the other pages", async () => {
    await expect(crawl([["a", "b"], ["c"]])).resolves.toEqual({ count: 3, errors: [] });
  });
});

describe("the products crawled before", () => {
  const address = (id: number) => `https://shop.example/p/${id}`;

  /** Crawl two lists of two products, and give the requested paths. */
  async function crawlLists(known?: KnownProducts) {
    const requested: string[] = [];
    const info: APIWebsiteInfo<string> = {
      domain: "https://shop.example",
      delayMs: 0,
      path: (product, page = 1) => ({ request: `https://shop.example/list/${page}`, product }),
      fetch: async ({ url }) => {
        requested.push(url.pathname);
        return new Response("");
      },
      async extract(_response, { data, product }) {
        const [, kind, number] = data.init.url.pathname.split("/");
        if (kind === "p") return { raw: [number], next: [] };
        const page = Number(number);
        const next = [page * 2 - 1, page * 2].map((id) => ({
          request: `${address(id)}?img=${id}`,
          product,
          productUrl: address(id),
        }));
        return { raw: [], next: page < 2 ? [...next, this.path!(product, page + 1)!] : next };
      },
    };
    const cache = new HybridCrawlCache();
    const stream = new CrawlStream(info, { cache, known });
    const errors: string[] = [];
    stream.on("data", () => {});
    stream.monitorStream.on("data", (chunk) => chunk?.error && errors.push(chunk.error.message));
    const ended = new Promise((resolve, reject) =>
      stream.once("end", resolve).once("error", reject)
    );
    stream.end(info.path!(Products.CPU, 1));
    await ended;
    cache.dispose?.();
    return { requested: requested.sort(), errors, skipped: stream.skipped };
  }

  it("are not requested again, but every list is still read", async () => {
    // Everything of the first list: the new one is in the second
    const known = new KnownProducts([address(1), address(2), address(3)]);
    await expect(crawlLists(known)).resolves.toEqual({
      requested: ["/list/1", "/list/2", "/p/4"],
      errors: [],
      skipped: 3,
    });
  });

  it("are requested when nothing is known", async () => {
    const { requested, skipped } = await crawlLists();
    expect([requested.length, skipped]).toEqual([6, 0]);
  });
});
