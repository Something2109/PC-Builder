import { ArgumentMetadata } from "@nestjs/common";
import { ArticleStatus } from "@pc-builder/shared/article";

import { QueryFilterPipe } from "./article.pipe";

const transform = (query: Record<string, string | string[]>) =>
  new QueryFilterPipe().transform(query, {} as ArgumentMetadata);

describe("QueryFilterPipe", () => {
  it("gives the trimmed search with the other filters", () => {
    expect(transform({ q: "  build a pc ", topic: "guides", status: "draft" })).toMatchObject({
      q: "build a pc",
      topic: "guides",
      status: ArticleStatus.Draft,
    });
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
