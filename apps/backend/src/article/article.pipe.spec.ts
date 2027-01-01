import { ArgumentMetadata } from "@nestjs/common";
import {
  ArticleDtoSchema,
  ArticleStatus,
  MAX_TAGS,
  MAX_TAG_LENGTH,
  normalizeTag,
} from "@pc-builder/shared/article";

import { QueryFilterPipe } from "./article.pipe";

const transform = (query: Record<string, string | string[]>) =>
  new QueryFilterPipe().transform(query, {} as ArgumentMetadata);

describe("QueryFilterPipe", () => {
  it("gives the trimmed search with the other filters", () => {
    expect(transform({ q: "  build a pc ", topic: "guides", status: "draft" })).toMatchObject({
      q: "build a pc",
      topic: ["guides"],
      status: ArticleStatus.Draft,
    });
  });

  it("reads repeated topic and tag values, normalises tags, and caps each at 10", () => {
    const many = Array.from({ length: 12 }, (_, i) => `item-${i}`);

    expect(
      transform({
        topic: [" guide ", "guide", "news", ""],
        tag: ["  RAM  DDR5 ", "ram ddr5", "e\u0301", "É", "50%", "part_id", "it's", "  "],
      })
    ).toMatchObject({
      topic: ["guide", "news"],
      tag: ["ram ddr5", "é", "50%", "part_id", "it's"],
    });

    const capped = transform({ topic: many, tag: ["a", "A", ...many] });
    expect(capped.topic).toEqual(many.slice(0, 10));
    expect(capped.tag).toEqual(["a", ...many.slice(0, MAX_TAGS - 1)]);
  });

  it("omits topic and tag when all values are empty", () => {
    const result = transform({ topic: ["", "  "], tag: "" });
    expect(result).not.toHaveProperty("topic");
    expect(result).not.toHaveProperty("tag");
  });

  it.each([[{}], [{ q: "" }], [{ q: "  \t " }], [{ q: ["a", "b"] }]])(
    "gives no search for %j",
    (query: Record<string, string | string[]>) => {
      expect(transform(query)).not.toHaveProperty("q");
    }
  );

  it("cuts a long search at 200 characters, and never in the middle of one", () => {
    expect(transform({ q: ` ${"a".repeat(300)}` }).q).toBe("a".repeat(200));
    expect(transform({ q: "😀".repeat(300) }).q).toBe("😀".repeat(200));
  });
});

describe("tag normalisation and schema limits", () => {
  const input = (tag?: unknown) => ({ title: "Title", standfirst: "", content: [], tag });
  const parse = (tag?: unknown) => ArticleDtoSchema.safeParse(input(tag));

  it("normalises to NFC, lower case, single spaces, trimmed", () => {
    expect(normalizeTag("  Đồ\t\tHọa  ")).toBe("đồ họa");
    expect(normalizeTag("Cafe\u0301")).toBe("café");
  });

  it("defaults missing tags to an empty array and deduplicates after normalisation", () => {
    expect(ArticleDtoSchema.parse(input(undefined)).tag).toEqual([]);
    expect(
      ArticleDtoSchema.parse(input(["", "  ", "RAM", "ram", "e\u0301", "É", "  pc   build "])).tag
    ).toEqual(["ram", "é", "pc build"]);
  });

  it("enforces at most 10 unique tags of 30 characters each", () => {
    const ten = Array.from({ length: MAX_TAGS }, (_, i) => `t${i}`);
    expect(ArticleDtoSchema.parse(input([...ten, "T0"])).tag).toEqual(ten);
    expect(parse([...ten, "extra"]).success).toBe(false);

    expect(parse(["a".repeat(MAX_TAG_LENGTH)]).success).toBe(true);
    expect(parse([`  ${"a".repeat(MAX_TAG_LENGTH)}  `]).success).toBe(true);
    expect(parse(["😀".repeat(MAX_TAG_LENGTH)]).success).toBe(true);
    expect(parse(["a".repeat(MAX_TAG_LENGTH + 1)]).success).toBe(false);
    expect(parse(["😀".repeat(MAX_TAG_LENGTH + 1)]).success).toBe(false);
  });
});
