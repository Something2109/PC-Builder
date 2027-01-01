import { ArticleDtoSchema, ArticleStatus } from "@pc-builder/shared/article";

import { describeOnMySQL, openTestDatabase } from "@/models/testing";

/** The filters and counts of tags are SQL of MySQL, which the other tests replace. */
describeOnMySQL("Article tags on MySQL", () => {
  let close: () => Promise<void>;
  let service: any;

  const add = (title: string, tag: string[], status = ArticleStatus.Published) =>
    service.create(
      ArticleDtoSchema.parse({
        ...{ title, standfirst: "Text", tag, status },
        ...{ topic: ["guide"], part: [], content: [] },
      })
    );
  const page = { page: 1, limit: 10 };
  const titles = async (criteria: object) =>
    (await service.list({ ...page, ...criteria })).list.map(({ title }: any) => title).sort();

  beforeAll(async () => {
    ({ close } = await openTestDatabase());
    const { ArticleService } = require("./article.service");
    service = new ArticleService(require("@/models/article/Article.entity").default);
    await add("First", ["BIOS", "điện áp", '100% "ổn"']);
    await add("Second", ["bios", "a_b"]);
    await add("Hidden", ["bios", "nháp"], ArticleStatus.Draft);
  }, 60_000);

  afterAll(() => close?.());

  it("filters by any of the tags, and by every filter", async () => {
    expect(await titles({ tag: ["điện áp", "a_b"] })).toEqual(["First", "Second"]);
    expect(await titles({ tag: ["bios"], topic: ["introduction"] })).toEqual([]);
    expect(await titles({ topic: ["introduction", "guide"], tag: ["a_b"] })).toEqual(["Second"]);
  });

  it("finds the words of a tag as they are written", async () => {
    expect(await titles({ q: "100%" })).toEqual(["First"]);
    expect(await titles({ q: '"ổn"' })).toEqual(["First"]);
    expect(await titles({ q: "a_b" })).toEqual(["Second"]);
    expect(await titles({ q: "a%b" })).toEqual([]);
    expect(await titles({ q: "Điện" })).toEqual(["First"]);
  });

  it("counts the published tags and topics, the drafts too for editors", async () => {
    expect((await service.tags())[0]).toEqual({ name: "bios", count: 2 });
    expect(await service.tags("nháp")).toEqual([]);
    expect(await service.tags("nháp", true)).toEqual([{ name: "nháp", count: 1 }]);
    expect(await service.tags("ĐIỆN")).toEqual([{ name: "điện áp", count: 1 }]);
    expect(await service.topics()).toEqual([{ name: "guide", count: 2 }]);
    expect(await service.topics(true)).toEqual([{ name: "guide", count: 3 }]);
  });

  it("relates the articles with a tag in common", async () => {
    const related = await service.related("first", 4);
    expect(related.map(({ title }: any) => title)).toEqual(["Second"]);
  });
});
