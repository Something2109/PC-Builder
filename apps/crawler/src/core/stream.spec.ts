import { Products } from "@pc-builder/shared";

import { HybridCrawlCache } from "../storage/cache";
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
