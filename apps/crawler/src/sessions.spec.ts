import { Products, ScraperType } from "@pc-builder/shared";
import { fork } from "node:child_process";

import { ScraperEntry } from "./core/registry";
import { startSession } from "./sessions";

const child = { on: jest.fn() };
jest.mock("node:child_process", () => ({ fork: jest.fn(() => child) }));

const scraper = {
  name: "gskill",
  path: "gskill.ts",
  domain: "https://www.gskill.com",
  type: ScraperType.PARTS,
  supportedProducts: [Products.PSU],
} as unknown as ScraperEntry;

/** What the child process sends. */
const send = (message: unknown) =>
  child.on.mock.calls.findLast(([name]) => name === "message")[1](message);
const exit = () => child.on.mock.calls.findLast(([name]) => name === "exit")[1](0, null);

const lastArguments = () => (fork as jest.Mock).mock.lastCall[1] as string[];

it("leaves out the known products only when a file of them is given", () => {
  startSession(scraper);
  expect(lastArguments()).not.toContain("--known");

  startSession(scraper, [Products.PSU], "logs/known/1.json");
  expect(lastArguments().slice(-2)).toEqual(["--known", "logs/known/1.json"]);
});

it("sends the parts of a brand to be kept as they are, and the products of a shop as prices", async () => {
  const fetchMock = jest
    .spyOn(global, "fetch")
    .mockImplementation(async () => new Response(null, { status: 201 }));
  const info = { product: Products.PSU, request: { url: "https://x.example/list" }, data: {} };

  for (const type of [ScraperType.PARTS, ScraperType.SELLERS]) {
    const { done, session } = startSession({ ...scraper, type });
    send({ result: { url: "https://x.example/a", Watts: "750" }, info });
    send({ result: { name: "no address" }, info });
    exit();
    await done;

    const [url, init] = fetchMock.mock.lastCall!;
    const body = JSON.parse(init!.body as string);
    if (type === ScraperType.PARTS) {
      const part = { scraper: "gskill", sessionId: session.sessionId, product: "psu" };
      expect(url).toMatch(/\/crawler\/parts$/);
      expect(body.parts).toEqual([
        {
          ...part,
          url: "https://x.example/a",
          record: { url: "https://x.example/a", Watts: "750" },
        },
        { ...part, url: "https://x.example/list", record: { name: "no address" } },
      ]);
    } else {
      expect(url).toMatch(/\/crawler\/ingest$/);
      expect(body.items).toHaveLength(2);
    }
  }
  fetchMock.mockRestore();
});
