import { Products } from "@pc-builder/shared";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

import { Crawler } from "./core/crawler";
import { KnownProducts } from "./storage/known";
import { LocalFileStorageAdapter } from "./storage/storage";
import { ProcessWriter } from "./telemetry/ipc-writer";
import { isAPIWebsiteInfo } from "./types/interface";

/** Create an argument object based on the {@link process.argv} list */

let key;
const argumentList: Record<string, string[]> = {};

for (const arg of process.argv) {
  if (/^-{1,2}(\w|\d|-)+/.exec(arg)) {
    key = arg.replace(/-{1,2}/, "");
    argumentList[key] = [];
  } else if (key) {
    argumentList[key].push(arg);
  }
}

/** API path check */

const dirpath = process.cwd();
let filepath = argumentList["path"][0];

if (!filepath) {
  throw new Error("Cannot find path");
}

if (!filepath.endsWith(".js") && !filepath.endsWith(".ts")) {
  throw new Error(`Invalid file type: ${path.basename(filepath)}`);
}

if (!path.isAbsolute(filepath)) {
  filepath = path.join(dirpath, filepath);
}

if (!fs.existsSync(filepath)) {
  throw new Error(`Path ${filepath} is not exist.`);
}

const websiteInfo = require(filepath).default;

if (!isAPIWebsiteInfo(websiteInfo)) {
  throw new Error(
    `The default object in the path: ${filepath} is not implemented the API the crawler required.`
  );
}

/** Product argument check */

const productList = argumentList["product"]
  ? z.array(z.enum(Products)).parse(argumentList["product"])
  : Object.values(Products);

/** File path check and output creation */

let output;
let adapter;
if (process.connected) {
  output = new ProcessWriter();
} else if (argumentList["save-path"]?.[0]) {
  let savepath = argumentList["save-path"][0];

  if (!path.isAbsolute(savepath)) {
    savepath = path.join(dirpath, savepath);
  }

  adapter = new LocalFileStorageAdapter(savepath);
}

const sessionId = argumentList["session-id"]?.[0];

/**
 * `--known <files or folders>`: the data crawled before, whose products are left out.
 * Without it every page is read again, which also finds the changes of the old products.
 */
const known = argumentList["known"] && KnownProducts.read(argumentList["known"]);

/** Shutdown handling */

/**
 * Exit through process.exit() so that "exit" handlers (temporary cache cleanup) run.
 * With an IPC channel, a final message with a callback makes sure every earlier
 * message has been written before the process goes away.
 */
function exit(code: number) {
  if (process.connected && process.send) {
    process.send({ done: true, code }, undefined, undefined, () => process.exit(code));
  } else {
    process.exit(code);
  }
}

// Exit codes 128 + signal number, so the parent sees a non-zero code for a stopped crawl
process.once("SIGINT", () => exit(130));
process.once("SIGTERM", () => exit(143));
// Graceful stop request from the parent. Needed on Windows, where kill() terminates the
// process at once without running signal or exit handlers.
process.on("message", (message: unknown) => {
  if (message && typeof message === "object" && "stop" in message) exit(130);
});

/** Crawl session */

const crawler = new Crawler(websiteInfo, { output, adapter, sessionId, known });

crawler
  .crawl(productList)
  .then(() => {
    if (process.connected) {
      exit(0);
    } else {
      // Let pending file writes of the storage adapter flush before the process ends
      process.exitCode = 0;
    }
  })
  .catch((err) => {
    console.error(err);
    exit(1);
  });
