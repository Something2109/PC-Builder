import type { ArticleService } from "./article.service";

import { ConflictException, Logger } from "@nestjs/common";
import { ArticleDto, ArticleStatus, ContentName } from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";

import { describeOnMySQL, openTestDatabase } from "@/models/testing";

const OLD_ID = "67ace10589ccd1654816748e";

const dto = (values: Partial<ArticleDto> = {}): ArticleDto => ({
  title: "Build a PC",
  standfirst: "Step by step",
  topic: ["guides"],
  part: [Products.CPU],
  tag: [],
  content: [{ id: "a", type: ContentName.Paragraph, content: "Chọn CPU 😀" }],
  status: ArticleStatus.Published,
  ...values,
});

describeOnMySQL("ArticleService", () => {
  let close: () => Promise<void>;
  let model: any;
  let service: ArticleService;

  const page = { page: 1, limit: 10 };
  const titles = async (criteria: object = {}) =>
    (await service.list({ ...page, ...criteria })).list.map(({ title }) => title);
  /** An article as the database keeps it, without the checks of the service. */
  const insert = (values: object) =>
    model.bulkCreate([{ ...dto(), slug: null, views: 0, ...values }]);

  beforeAll(async () => {
    const database = await openTestDatabase();
    close = database.close;
    model = database.connection.models.article;
    const { ArticleService } = require("./article.service");
    service = new ArticleService(model);
  }, 60_000);

  afterAll(() => close?.());
  beforeEach(() => model.destroy({ where: {} }));

  describe("create", () => {
    it("keeps the article, and opens it by its id and its slug", async () => {
      const created = await service.create(dto({ cover: "/images/a.webp" }));

      expect(created).toMatchObject({
        ...dto({ cover: "/images/a.webp" }),
        ...{ slug: "build-a-pc", author: "admin", views: 0 },
        id: expect.stringMatching(/^[0-9a-f]{24}$/),
        publishedAt: expect.any(Date),
      });
      const { id, title, content } = created;
      expect(await service.getByIdOrSlug(id)).toMatchObject({ id, title, content });
      expect(await service.getByIdOrSlug("build-a-pc")).toMatchObject({ id, title, content });
    });

    it("gives each article its own slug, which is never too long", async () => {
      await service.create(dto());
      expect((await service.create(dto())).slug).toBe("build-a-pc-1");
      expect((await service.create(dto())).slug).toBe("build-a-pc-2");

      const title = "long ".repeat(500);
      const slugs = [await service.create(dto({ title })), await service.create(dto({ title }))];
      expect(slugs[0].slug).not.toBe(slugs[1].slug);
    });

    it("gives a usable slug to every title", async () => {
      const hex = "0123456789ABCDEF01234567";
      const slugs = {
        ...{ "C++": "article-c", "C#?": "article-c-1", "R9?": "article-r9" },
        ...{ New: "article-new", "New!": "article-new-1", [hex]: `article-${hex.toLowerCase()}` },
        ...{ News: "news", "RTX 5090": "rtx-5090" },
      };

      for (const [title, slug] of Object.entries(slugs)) {
        expect(await service.create(dto({ title }))).toMatchObject({ title, slug });
        expect(await service.getByIdOrSlug(slug)).toMatchObject({ title });
      }
    });

    it("refuses a product which does not exist", async () => {
      await expect(service.create(dto({ part: ["toaster"] }))).rejects.toThrow(/toaster/);
      expect(await model.count()).toBe(0);
    });
  });

  describe("list", () => {
    it("gives the published articles only, the newest first", async () => {
      const on = (day: number) => ({ publishedAt: new Date(2026, 1, day), slug: `on-${day}` });
      await insert({ title: "First", ...on(1) });
      await insert({ title: "Third", ...on(3) });
      await insert({ title: "Second", ...on(2) });
      await insert({ title: "Draft", status: ArticleStatus.Draft });

      expect(await titles()).toEqual(["Third", "Second", "First"]);
      expect(await titles({ limit: 1, page: 2 })).toEqual(["Second"]);
      expect(await titles({ status: ArticleStatus.Draft })).toEqual(["Draft"]);
      expect((await service.list(page)).list[0]).not.toHaveProperty("content");
    });

    it("tells how many there are on all the pages, and gives each of them once", async () => {
      const publishedAt = new Date(2026, 1, 1);
      for (let n = 0; n < 7; n++) await insert({ title: `Same day ${n}`, publishedAt });
      await insert({ title: "Draft", status: ArticleStatus.Draft });

      expect((await service.list({ page: 1, limit: 3 })).total).toBe(7);
      const pages = await Promise.all([1, 2, 3].map((n) => titles({ page: n, limit: 3 })));
      expect(new Set(pages.flat()).size).toBe(7);
    });

    it("finds the articles of topics, tags and a product", async () => {
      await service.create(
        dto({ title: "One", topic: ["guides", 'a "b"'], part: [], tag: ["ram ddr5", "50%"] })
      );
      await service.create(
        dto({
          title: "Two",
          topic: ["news"],
          part: [Products.PSU, "cpu"],
          tag: ["part_id", "it's"],
        })
      );
      await service.create(dto({ title: "Three", topic: ["tips"], part: [], tag: ["c:\\win"] }));

      expect(await titles({ topic: ["guides"] })).toEqual(["One"]);
      expect(await titles({ topic: ['a "b"'] })).toEqual(["One"]);
      expect(await titles({ topic: ["guide"] })).toEqual([]);
      expect((await titles({ topic: ["guides", "news"] })).sort()).toEqual(["One", "Two"]);
      expect(await titles({ tag: ["ram ddr5"] })).toEqual(["One"]);
      expect(await titles({ tag: ["50%"] })).toEqual(["One"]);
      expect(await titles({ tag: ["500"] })).toEqual([]);
      expect(await titles({ tag: ["part_id"] })).toEqual(["Two"]);
      expect(await titles({ tag: ["part-id"] })).toEqual([]);
      expect(await titles({ tag: ["it's"] })).toEqual(["Two"]);
      expect(await titles({ tag: ["c:\\win"] })).toEqual(["Three"]);
      expect((await titles({ tag: ["ram ddr5", "part_id"] })).sort()).toEqual(["One", "Two"]);
      expect(await titles({ part: Products.CPU })).toEqual(["Two"]);
      expect(await titles({ part: Products.CPU, topic: ["guides"] })).toEqual([]);
      expect(await titles({ topic: ["guides"], tag: ["part_id"] })).toEqual([]);
      expect(await titles({ topic: ["guides", "news"], tag: ["part_id"] })).toEqual(["Two"]);
    });

    it("sorts by a known column, and ignores the others", async () => {
      await service.create(dto({ title: "Bbb" }));
      await service.create(dto({ title: "Aaa" }));

      expect(await titles({ sort_key: "title", sort_order: "asc" })).toEqual(["Aaa", "Bbb"]);
      expect(await titles({ sort_key: "title", sort_order: "desc" })).toEqual(["Bbb", "Aaa"]);
      expect(await titles({ sort_key: "price" })).toHaveLength(2);
    });

    it("lists articles with a large content", async () => {
      const content = [{ id: "a", type: ContentName.Paragraph, content: "x".repeat(90_000) }];
      for (let n = 0; n < 30; n++) await insert({ title: `Large ${n}`, content });

      expect(await titles({ limit: 50 })).toHaveLength(30);
    });

    it("does not hide the others when one is broken", async () => {
      const warn = jest.spyOn(Logger.prototype, "warn").mockImplementation();
      await insert({ id: OLD_ID, title: "Hi" });
      await insert({ title: "Good" });

      expect(await titles()).toEqual(["Good"]);
      expect(warn).toHaveBeenCalledWith(expect.stringMatching(`${OLD_ID}.*title`));
      warn.mockRestore();
    });
  });

  describe("search", () => {
    const { Draft } = ArticleStatus;
    const add = (title: string, standfirst = "", values = {}) =>
      service.create(dto({ title, standfirst, ...values }));

    it("finds the articles with every word in the title or the standfirst", async () => {
      await add("Build a quiet PC", "With a big cooler");
      await add("Choose a cooler", "Air or water");
      await add("A draft cooler", "", { status: Draft });

      expect((await titles({ q: "COOLER" })).sort()).toEqual([
        "Build a quiet PC",
        "Choose a cooler",
      ]);
      expect(await titles({ q: "cooler  quiet" })).toEqual(["Build a quiet PC"]);
      expect(await titles({ q: "cool wat" })).toEqual(["Choose a cooler"]);
      expect(await titles({ q: "cooler keyboard" })).toEqual([]);
      expect(await titles({ q: "cooler", status: Draft })).toEqual(["A draft cooler"]);
      for (const q of ["", "  "]) expect(await titles({ q })).toHaveLength(2);
    });

    it("takes the wildcards and the quotes as plain characters", async () => {
      await add("Save 50% now");
      await add("Save 500 now");
      await add("The part_id");
      await add("The part-id");
      await add("In C:\\Windows");
      await add("It's here");

      expect(await titles({ q: "50%" })).toEqual(["Save 50% now"]);
      expect(await titles({ q: "part_id" })).toEqual(["The part_id"]);
      expect(await titles({ q: "\\" })).toEqual(["In C:\\Windows"]);
      expect(await titles({ q: "c:\\win" })).toEqual(["In C:\\Windows"]);
      expect(await titles({ q: "it's" })).toEqual(["It's here"]);
    });

    it("finds articles by words in their tags, including special characters and accents", async () => {
      await add("One", "", { tag: ["ram ddr5", "hỗ trợ kỹ thuật"] });
      await add("Two", "", { tag: ["50%", "part_id", "it's", "c:\\win", 'a "b"'] });
      await add("Three", "", { tag: ["500", "part-id", "plain"] });

      expect(await titles({ q: "ddr5" })).toEqual(["One"]);
      expect(await titles({ q: "ho tro" })).toEqual(["One"]);
      expect(await titles({ q: "50%" })).toEqual(["Two"]);
      expect(await titles({ q: "part_id" })).toEqual(["Two"]);
      expect(await titles({ q: "it's" })).toEqual(["Two"]);
      expect(await titles({ q: "c:\\win" })).toEqual(["Two"]);
      expect(await titles({ q: 'a "b"' })).toEqual(["Two"]);
      expect(await titles({ q: "[" })).toEqual([]);
    });

    it("combines with the other filters and the pages", async () => {
      for (const n of [1, 2, 3]) await add(`Guide ${n}`);
      await add("Guide 4", "", { topic: ["news"] });
      await add("Other");

      const found = await service.list({ page: 2, limit: 2, q: "guide", topic: ["guides"] });
      expect(found.total).toBe(3);
      expect(found.list).toHaveLength(1);
    });

    it("finds the words without their accents, in both directions", async () => {
      await add("Hỗ trợ kỹ thuật");
      await add("Ho tro ky thuat");
      const both = ["Ho tro ky thuat", "Hỗ trợ kỹ thuật"];

      for (const q of ["ho tro", "HỖ TRỢ", "hỗ trợ", "hỗ trợ".normalize("NFD")]) {
        expect((await titles({ q })).sort()).toEqual(both);
      }
    });

    it("takes đ for d", async () => {
      await add("Đồ họa");

      expect(await titles({ q: "đo hoa" })).toEqual(["Đồ họa"]);
      expect(await titles({ q: "do hoa" })).toEqual(["Đồ họa"]);
    });
  });

  describe("tags and topics", () => {
    it("counts used tags and topics, most used first then by name, respecting drafts", async () => {
      await service.create(
        dto({ title: "Article A", topic: ["guide"], tag: ["ram", "ddr5", "đồ họa"] })
      );
      await service.create(
        dto({ title: "Article B", topic: ["guide", "news"], tag: ["ram", "do hoa"] })
      );
      await service.create(
        dto({
          title: "Article C",
          topic: ["guide", "draft-only"],
          tag: ["ram", "draft-tag", "50%", "part_id", "it's"],
          status: ArticleStatus.Draft,
        })
      );
      await service.create(
        dto({
          title: "Article D",
          topic: ["archived-only"],
          tag: ["archived-tag"],
          status: ArticleStatus.Archived,
        })
      );

      expect(await service.topics(false)).toEqual([
        { name: "guide", count: 2 },
        { name: "news", count: 1 },
      ]);
      expect(await service.topics(true)).toEqual([
        { name: "guide", count: 3 },
        { name: "draft-only", count: 1 },
        { name: "news", count: 1 },
      ]);
      expect(await service.tags(undefined, false)).toEqual([
        { name: "ram", count: 2 },
        { name: "ddr5", count: 1 },
        { name: "do hoa", count: 1 },
        { name: "đồ họa", count: 1 },
      ]);
      expect(await service.tags("do hoa", false)).toEqual([{ name: "do hoa", count: 1 }]);
      expect(await service.tags("50%", true)).toEqual([{ name: "50%", count: 1 }]);
      expect(await service.tags("part_id", true)).toEqual([{ name: "part_id", count: 1 }]);
      expect(await service.tags("it's", true)).toEqual([{ name: "it's", count: 1 }]);
      expect(await service.tags("draft", false)).toEqual([]);
      expect(await service.tags("draft", true)).toEqual([{ name: "draft-tag", count: 1 }]);
    });
  });

  describe("related", () => {
    const { CPU, RAM, PSU } = Products;

    it("gives the other articles with the most in common, without their content", async () => {
      const add = (title: string, topic: string[], part: Products[], values = {}) =>
        service.create(dto({ title, topic, part, ...values }));
      const { id, slug } = await add("This one", ["guides"], [CPU, RAM], { tag: ["ddr5"] });
      await add("Same topic", ["guides"], []);
      await add("Same tag", ["news"], [], { tag: ["ddr5"] });
      await add("One product", ["news"], [RAM]);
      await add("Everything", ["guides"], [CPU, RAM], { tag: ["ddr5"] });
      await add("Nothing", ["news"], [PSU]);
      await add("A draft", ["guides"], [CPU, RAM], { tag: ["ddr5"], status: ArticleStatus.Draft });

      const related = await service.related(id, 5);
      const titles = related.map(({ title }) => title);
      // A product and a tag count the same: the newest is first, which one second does not tell
      expect([titles[0], titles[3]]).toEqual(["Everything", "Same topic"]);
      expect(titles.slice(1, 3).sort()).toEqual(["One product", "Same tag"]);
      expect(related[0]).not.toHaveProperty("content");
      expect(await service.related(slug, 1)).toHaveLength(1);
    });

    it("finds related articles when only tags overlap", async () => {
      const { id } = await service.create(dto({ topic: [], part: [], tag: ["cooling"] }));
      await service.create(dto({ title: "Match", topic: [], part: [], tag: ["cooling"] }));

      expect((await service.related(id, 4)).map(({ title }) => title)).toEqual(["Match"]);
    });

    it("gives nothing for a draft, for no article, and for one without topic, product and tag", async () => {
      await service.create(dto());
      const draft = await service.create(dto({ status: ArticleStatus.Draft }));
      const plain = await service.create(dto({ topic: [], part: [], tag: [] }));

      for (const id of [draft.id, "nothing", plain.id]) {
        expect(await service.related(id, 4)).toEqual([]);
      }
    });
  });

  it("keeps the name of who made the article, whoever changes it", async () => {
    const { id, author } = await service.create(dto(), "Lan Anh");
    expect(author).toBe("Lan Anh");

    const changes = { ...dto(), author: "Someone else" };
    expect(await service.update(id, changes)).toMatchObject({ author: "Lan Anh" });
  });

  describe("getByIdOrSlug", () => {
    it("shows a draft in a preview only", async () => {
      const { slug } = await service.create(dto({ status: ArticleStatus.Draft }));

      expect(await service.getByIdOrSlug(slug)).toBeNull();
      expect(await service.getByIdOrSlug(slug, true)).toMatchObject({ slug, publishedAt: null });
      expect(await service.getByIdOrSlug("nothing", true)).toBeNull();
    });

    it("counts the views, which are not a change of the article", async () => {
      const date = new Date("2026-01-01T00:00:00.000Z");
      await insert({ slug: "read", createdAt: date, updatedAt: date });

      await service.getByIdOrSlug("read");

      let row: any;
      for (let n = 0; n < 50 && !row?.views; n++) {
        await new Promise((resolve) => setTimeout(resolve, 20));
        row = await model.findOne({ raw: true });
      }
      expect(row).toMatchObject({ views: 1, updatedAt: date });
    });
  });

  it("does not count the preview of an editor as a view", async () => {
    await insert({ slug: "read" });
    const increment = jest.spyOn(model, "increment");

    try {
      expect(await service.getByIdOrSlug("read", true)).toMatchObject({ slug: "read" });
      expect(increment).not.toHaveBeenCalled();
      await service.getByIdOrSlug("read");
      expect(increment).toHaveBeenCalledTimes(1);
    } finally {
      increment.mockRestore();
    }
  });

  describe("the version which was changed", () => {
    const MESSAGE =
      "This article was changed after you opened it. Your changes are not saved: copy them, then reload the page.";
    const date = new Date("2026-01-01T00:00:00.000Z");
    const insertOld = () => insert({ id: OLD_ID, slug: "old", createdAt: date, updatedAt: date });
    const stored = (id = OLD_ID) => model.findByPk(id, { raw: true });

    it("refuses to overwrite a later one", async () => {
      await insertOld();
      await service.update(OLD_ID, { ...dto({ title: "First" }), updatedAt: date });

      const late = service.update(OLD_ID, { ...dto({ title: "Second" }), updatedAt: date });
      await expect(late).rejects.toThrow(new ConflictException(MESSAGE));
      await expect(late).rejects.toBeInstanceOf(ConflictException);
      expect(await stored()).toMatchObject({ title: "First" });
    });

    it("compares whole seconds, and never saves the time of the request", async () => {
      await insertOld();
      const updatedAt = new Date(date.getTime() + 999);

      await service.update(OLD_ID, { ...dto({ title: "Other" }), updatedAt });
      expect((await stored()).updatedAt.getTime()).toBeGreaterThan(Date.now() - 60_000);
    });

    it("gives the time which is stored, to send with the next save", async () => {
      const created = await service.create(dto());
      const { id } = created;
      let updatedAt = created.updatedAt!;

      // Many saves in one second: each of them is a new version
      for (const title of ["One", "Two", "Three"]) {
        const saved = await service.update(id, { ...dto({ title }), updatedAt });
        expect(saved!.updatedAt!.getTime()).toBeGreaterThan(updatedAt.getTime());
        updatedAt = saved!.updatedAt!;
        expect((await stored(id)).updatedAt).toEqual(updatedAt);
      }
    });

    it("saves one of two simultaneous changes, even right after the last save", async () => {
      const { id, updatedAt } = await service.create(dto());

      const results = await Promise.allSettled(
        ["One", "Two"].map((title) => service.update(id, { ...dto({ title }), updatedAt }))
      );
      expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
      const refused = results.find(({ status }) => status === "rejected") as PromiseRejectedResult;
      expect(refused.reason).toBeInstanceOf(ConflictException);
    });

    it("is another one once the article is published", async () => {
      const draft = dto({ status: ArticleStatus.Draft });
      const { id, updatedAt } = await service.create(draft);
      await service.publish(id);

      await expect(service.update(id, { ...draft, updatedAt })).rejects.toThrow(ConflictException);
    });

    it("is not checked without its time", async () => {
      await insertOld();
      await service.update(OLD_ID, dto({ title: "First" }));

      expect(await service.update(OLD_ID, dto({ title: "Second" }))).toMatchObject({
        title: "Second",
      });
    });
  });

  describe("update, publish and delete", () => {
    it("changes the article but not its slug", async () => {
      const { id } = await service.create(dto({ status: ArticleStatus.Draft }));
      const changes = dto({ title: "Other", topic: [], status: ArticleStatus.Published });

      expect(await service.update(id, changes)).toMatchObject({ ...changes, slug: "build-a-pc" });
      expect(await service.getByIdOrSlug(id)).toMatchObject({
        ...changes,
        publishedAt: expect.any(Date),
      });
    });

    it("publishes a draft", async () => {
      const { id } = await service.create(dto({ status: ArticleStatus.Draft }));

      await service.publish(id);
      expect(await service.getByIdOrSlug(id)).toMatchObject({
        status: ArticleStatus.Published,
        publishedAt: expect.any(Date),
      });
    });

    it("gives back the deleted article", async () => {
      const { id } = await service.create(dto());

      expect(await service.delete(id)).toMatchObject({ id, title: "Build a PC" });
      expect(await model.count()).toBe(0);
    });

    it("tells when there is no such article", async () => {
      expect(await service.update("nothing", dto())).toBeNull();
      expect(await service.publish(OLD_ID)).toBeNull();
      expect(await service.delete(OLD_ID)).toBeNull();
    });
  });

  it("takes the cover and the icon away when they are left out of the update", async () => {
    const { id } = await service.create(dto({ cover: "/images/a.webp", icon: "🧠" }));

    const updated = await service.update(id, dto());

    for (const article of [updated, await service.getByIdOrSlug(id)]) {
      expect(article).toMatchObject({ id });
      expect(article).not.toHaveProperty("cover");
      expect(article).not.toHaveProperty("icon");
    }
  });

  it("opens the oldest articles by their id until they are saved, which gives them a slug", async () => {
    await service.create(dto({ title: "Old Article" }));
    await insert({ id: OLD_ID, title: "Old Article", status: ArticleStatus.Draft });

    const { list } = await service.list({ ...page, status: ArticleStatus.Draft });
    expect(list[0]).toMatchObject({ id: OLD_ID, slug: OLD_ID });
    expect(await service.getByIdOrSlug(OLD_ID, true)).toMatchObject({ slug: OLD_ID });
    expect((await service.publish(OLD_ID))?.slug).toBe("old-article-1");
  });

  it("reads null tags from an older row as an empty list", async () => {
    const spy = jest.spyOn(model, "findOne").mockResolvedValueOnce({
      get: () => ({
        id: OLD_ID,
        slug: "old",
        title: "Old Article",
        standfirst: "",
        author: "admin",
        cover: null,
        icon: null,
        topic: [],
        part: [],
        tag: null,
        content: [],
        status: ArticleStatus.Published,
        views: 0,
        publishedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    });

    try {
      expect(await service.getByIdOrSlug("old", true)).toMatchObject({ tag: [] });
    } finally {
      spy.mockRestore();
    }
  });

  it.each([
    ["c", "C++"],
    ["new", "New"],
    ["tags", "Tags"],
    ["topics", "Topics"],
    ["0123456789abcdef01234567", "0123456789abcdef01234567"],
  ])("replaces the unusable slug %s when the article is saved", async (slug, title) => {
    for (const save of ["update", "publish"] as const) {
      await model.destroy({ where: {} });
      await insert({ id: OLD_ID, slug, title });

      expect((await service.list(page)).list).toMatchObject([{ id: OLD_ID, slug: OLD_ID }]);
      expect(await service.getByIdOrSlug(OLD_ID)).toMatchObject({ slug: OLD_ID });

      const saved =
        save === "update"
          ? await service.update(OLD_ID, dto({ title }))
          : await service.publish(OLD_ID);
      expect(saved).toMatchObject({ slug: `article-${slug}` });
      expect(await service.getByIdOrSlug(`article-${slug}`)).toMatchObject({ id: OLD_ID });
    }
  });
});
