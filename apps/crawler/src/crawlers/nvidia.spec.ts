import { JSDOM } from "jsdom";

import { Products } from "../types/Enum";
import { CrawlInfo, InternalStage } from "../types/interface";
import NvidiaCrawler from "./parts/nvidia";

const fetchInfo = (): CrawlInfo<InternalStage.Fetch> => ({
  stage: InternalStage.Fetch,
  product: Products.GPU,
  index: 0,
  request: { url: new URL("https://www.nvidia.com/en-us/geforce/graphics-cards/compare") },
  data: {
    [InternalStage.Init]: {
      url: new URL("https://www.nvidia.com/en-us/geforce/graphics-cards/compare"),
    },
    [InternalStage.Fetch]: "cache-key",
  },
});

const extractInfo = (): CrawlInfo<InternalStage.Extract> => ({
  stage: InternalStage.Extract,
  product: Products.GPU,
  index: 0,
  request: { url: new URL("https://www.nvidia.com/en-us/geforce/graphics-cards/compare") },
  data: {
    [InternalStage.Init]: {
      url: new URL("https://www.nvidia.com/en-us/geforce/graphics-cards/compare"),
    },
    [InternalStage.Fetch]: "cache-key",
    [InternalStage.Extract]: null,
  },
});

describe("NVIDIA parts crawler", () => {
  it("builds the compare URL for GPU and returns null for other products", () => {
    expect(NvidiaCrawler.path!(Products.GPU, 1)).toEqual({
      product: Products.GPU,
      request: { url: new URL("https://www.nvidia.com/en-us/geforce/graphics-cards/compare") },
    });
    expect(NvidiaCrawler.path!(Products.CPU, 1)).toBeNull();
  });

  it("extracts all table elements from the page", async () => {
    const result = (await NvidiaCrawler.extract(
      new Response(
        `<div><table><tr><td>A</td></tr></table><table><tr><td>B</td></tr></table></div>`
      ),
      fetchInfo()
    )) as { raw: HTMLTableElement[]; next: unknown[] };

    expect(result.raw).toHaveLength(2);
    expect(result.next).toEqual([]);
  });

  it("parses comparison columns keyed by header using blank-space header columns as property names", async () => {
    const table = new JSDOM(`
      <table>
        <tr>
          <th> </th>
          <th>RTX 4090</th>
          <th>RTX 4080</th>
        </tr>
        <tr>
          <td>Memory</td>
          <td>24 GB</td>
          <td>16 GB</td>
        </tr>
        <tr>
          <td>Memory Type</td>
          <td>GDDR6X</td>
          <td>GDDR6X</td>
        </tr>
      </table>
    `).window.document.querySelector("table")!;

    expect(await NvidiaCrawler.parse!(table, extractInfo())).toEqual({
      "RTX 4090": {
        Memory: "24 GB",
        "Memory Type": "GDDR6X",
      },
      "RTX 4080": {
        Memory: "16 GB",
        "Memory Type": "GDDR6X",
      },
    });
  });
});
