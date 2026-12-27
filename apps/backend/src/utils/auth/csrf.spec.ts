import { skipCsrfProtection } from "./csrf";

describe("skipCsrfProtection", () => {
  const skips = (originalUrl: string) => skipCsrfProtection({ originalUrl });

  it("skips the crawler's internal ingest endpoints, query string or not", () => {
    expect(skips("/api/crawler/ingest")).toBe(true);
    expect(skips("/api/crawler/parts")).toBe(true);
    expect(skips("/api/crawler/trace")).toBe(true);
    expect(skips("/api/crawler/trace?batch=1")).toBe(true);
  });

  it("keeps protecting the other crawler routes and near-miss paths", () => {
    expect(skips("/api/crawler/start")).toBe(false);
    expect(skips("/api/crawler/extract")).toBe(false);
    expect(skips("/api/crawler/ingest/extra")).toBe(false);
    expect(skips("/crawler/ingest")).toBe(false);
  });

  it("skips the auth routes only", () => {
    expect(skips("/api/auth/login")).toBe(true);
    expect(skips("/api/authors")).toBe(false);
    expect(skips("/api/account/password")).toBe(false);
    expect(skips("/api/article")).toBe(false);
    expect(skips("/api/mapper/map/cpu")).toBe(false);
    expect(skips("/api/part/cpu/bulk")).toBe(false);
  });

  it("ignores the query string", () => {
    expect(skips("/api/part/cpu/some-part?a=/bulk")).toBe(false);
    expect(skips("/api/article?next=/api/auth/login")).toBe(false);
  });
});
