import express, { Request, Response } from "express";
import { once } from "node:events";
import { AddressInfo } from "node:net";

import { largeBodies } from "./body-limits";

describe("largeBodies", () => {
  const app = express();
  for (const [path, parse] of largeBodies()) app.use(path, parse);
  app.use(express.json());
  app.use((req: Request, res: Response) => res.json({ size: JSON.stringify(req.body).length }));
  // The refusals are expected
  app.use((err: { status: number }, _req: Request, res: Response, _next: unknown) =>
    res.sendStatus(err.status)
  );

  const server = app.listen(0, "127.0.0.1");
  beforeAll(() => server.address() ?? once(server, "listening"));
  afterAll(() => server.close());

  const send = async (path: string, kilobytes: number, method = "POST") => {
    const { port } = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "x".repeat(kilobytes * 1024) }),
    });
    return response.status;
  };

  it("takes a long article, new or changed", async () => {
    expect(await send("/api/article", 900)).toBe(200);
    expect(await send("/api/article/aaaaaaaaaaaaaaaaaaaaaaaa", 900, "PUT")).toBe(200);
    expect(await send("/api/article", 1100)).toBe(413);
  });

  it("takes the batches of records", async () => {
    expect(await send("/api/crawler/ingest", 5000)).toBe(200);
    expect(await send("/api/part/cpu/bulk", 5000)).toBe(200);
  });

  it("keeps the others small", async () => {
    expect(await send("/api/auth/login", 90)).toBe(200);
    expect(await send("/api/auth/login", 110)).toBe(413);
    expect(await send("/api/part/cpu", 110)).toBe(413);
  });
});
