import { Products, ScraperType } from "@pc-builder/shared";
import { fork } from "node:child_process";

import { ScraperEntry } from "./core/registry";
import { startSession } from "./sessions";

jest.mock("node:child_process", () => ({ fork: jest.fn(() => ({ on: jest.fn() })) }));

const scraper = {
  name: "gskill",
  path: "gskill.ts",
  domain: "https://www.gskill.com",
  type: ScraperType.PARTS,
  supportedProducts: [Products.PSU],
} as unknown as ScraperEntry;

const lastArguments = () => (fork as jest.Mock).mock.lastCall[1] as string[];

it("leaves out the known products only when a file of them is given", () => {
  startSession(scraper);
  expect(lastArguments()).not.toContain("--known");

  startSession(scraper, [Products.PSU], "logs/known/1.json");
  expect(lastArguments().slice(-2)).toEqual(["--known", "logs/known/1.json"]);
});
