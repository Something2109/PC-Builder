import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { KnownProducts } from "./storage/known";

const logDir = mkdtempSync(path.join(tmpdir(), "crawler-known-parts-"));
let client: typeof import("./known-parts");
let fetchMock: jest.SpyInstance;

beforeAll(() => {
  // The module reads its configuration when loaded
  process.env.CRAWLER_LOG_DIR = logDir;
  process.env.BACKEND_URL = "http://backend.test/api";
  process.env.CRAWLER_INGEST_TOKEN = "tok";
  jest.isolateModules(() => {
    client = require("./known-parts");
  });
});
afterAll(() => rmSync(logDir, { recursive: true, force: true }));

beforeEach(() => {
  fetchMock = jest.spyOn(global, "fetch");
  jest.spyOn(console, "error").mockImplementation();
});
afterEach(() => jest.restoreAllMocks());

it("writes the pages of the saved parts to a file which --known reads", async () => {
  fetchMock.mockResolvedValue(Response.json(["https://www.gskill.com/product/1/A"]));

  const known = KnownProducts.read([await client.saveKnownParts()]);

  expect(known.size).toBe(1);
  expect(known.has("https://www.gskill.com/product/1/A")).toBe(true);
  expect(fetchMock).toHaveBeenCalledWith(
    "http://backend.test/api/crawler/known",
    expect.objectContaining({ headers: expect.objectContaining({ "x-crawler-token": "tok" }) })
  );
});

it("fails when the backend refuses, instead of crawling every page again", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 403 }));
  await expect(client.saveKnownParts()).rejects.toThrow("403");
});
