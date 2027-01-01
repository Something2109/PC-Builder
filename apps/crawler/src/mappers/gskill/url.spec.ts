import { RecordReader } from "../core/reader";
import { readUrl } from "./url";

describe("G.Skill readUrl", () => {
  it("extracts categoryId, seriesId and slug from a product URL", () => {
    const url = "https://www.gskill.com/product/165/374/1642064699/F5-6000J3636F16GX2-TZ5NR";
    expect(readUrl(new RecordReader({ url }))).toEqual({
      url,
      categoryId: "165",
      seriesId: "374",
      slug: "F5-6000J3636F16GX2-TZ5NR",
    });
  });

  it("strips the trailing -EOL suffix from the slug", () => {
    const url = "https://www.gskill.com/product/165/184/1536045480/F4-3200C16D-16GVKB-EOL";
    expect(readUrl(new RecordReader({ url }))).toEqual({
      url,
      categoryId: "165",
      seriesId: "184",
      slug: "F4-3200C16D-16GVKB",
    });
  });

  it("returns undefined for missing, non-matching or query-suffixed URLs", () => {
    expect(readUrl(new RecordReader({}))).toBeUndefined();
    expect(readUrl(new RecordReader({ url: "https://www.gskill.com/products" }))).toBeUndefined();
    expect(
      readUrl(
        new RecordReader({
          url: "https://www.gskill.com/product/165/374/1642064699/F5-6000J3636F16GX2-TZ5NR?tab=spec",
        })
      )
    ).toBeUndefined();
  });
});
