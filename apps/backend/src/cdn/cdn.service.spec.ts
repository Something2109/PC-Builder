import { BadRequestException } from "@nestjs/common";
import { mkdtempSync, readFileSync, rmSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import sharp from "sharp";

import { CdnService } from "./cdn.service";

describe("CdnService.saveUpload", () => {
  let folder: string;
  let service: CdnService;

  beforeAll(() => {
    folder = mkdtempSync(join(tmpdir(), "cdn-"));
    const cwd = jest.spyOn(process, "cwd").mockReturnValue(folder);
    service = new CdnService();
    cwd.mockRestore();
  });
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  it("stores a picture as WebP, reduced to the largest side", async () => {
    const png = await sharp({
      create: { width: 3000, height: 1500, channels: 3, background: "red" },
    })
      .png()
      .toBuffer();

    const { url } = await service.saveUpload(png);

    expect(url).toMatch(/^\/cdn\/uploads\/[0-9a-f-]{36}\.webp$/);
    const stored = await sharp(readFileSync(join(folder, url))).metadata();
    expect(stored).toMatchObject({ format: "webp", width: 2000, height: 1000 });
  });

  it.each([
    ["a web page", "<html><script>alert(1)</script></html>"],
    ["an SVG", '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"></svg>'],
    ["an empty file", ""],
  ])("refuses %s", async (_, content) => {
    await expect(service.saveUpload(Buffer.from(content))).rejects.toThrow(BadRequestException);
  });
});
