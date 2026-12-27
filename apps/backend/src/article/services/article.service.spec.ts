import type { ArticleService } from "./article.service";

import { Logger } from "@nestjs/common";
import { ArticleDto, ArticleStatus, ContentName } from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";

import { describeOnMySQL, openTestDatabase } from "@/models/testing";

const OLD_ID = "67ace10589ccd1654816748e";

const dto = (values: Partial<ArticleDto> = {}): ArticleDto => ({
  title: "Build a PC",
  standfirst: "Step by step",
  topic: ["guides"],
  part: [Products.CPU],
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

    it("finds the articles of a topic and of a product", async () => {
      await service.create(dto({ title: "One", topic: ["guides", 'a "b"'], part: [] }));
      await service.create(dto({ title: "Two", topic: ["news"], part: [Products.PSU, "cpu"] }));

      expect(await titles({ topic: "guides" })).toEqual(["One"]);
      expect(await titles({ topic: 'a "b"' })).toEqual(["One"]);
      expect(await titles({ topic: "guide" })).toEqual([]);
      expect(await titles({ part: Products.CPU })).toEqual(["Two"]);
      expect(await titles({ part: Products.CPU, topic: "guides" })).toEqual([]);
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

  describe("related", () => {
    const { CPU, RAM, PSU } = Products;

    it("gives the other articles with the most in common, without their content", async () => {
      const add = (title: string, topic: string[], part: Products[], values = {}) =>
        service.create(dto({ title, topic, part, ...values }));
      const { id, slug } = await add("This one", ["guides"], [CPU, RAM]);
      await add("Same topic", ["guides"], []);
      await add("One product", ["news"], [RAM]);
      await add("Everything", ["guides"], [CPU, RAM]);
      await add("Nothing", ["news"], [PSU]);
      await add("A draft", ["guides"], [CPU, RAM], { status: ArticleStatus.Draft });

      const related = await service.related(id, 4);
      expect(related.map(({ title }) => title)).toEqual([
        "Everything",
        "One product",
        "Same topic",
      ]);
      expect(related[0]).not.toHaveProperty("content");
      expect(await service.related(slug, 1)).toHaveLength(1);
    });

    it("gives nothing for a draft, for no article, and for one without topic and product", async () => {
      await service.create(dto());
      const draft = await service.create(dto({ status: ArticleStatus.Draft }));
      const plain = await service.create(dto({ topic: [], part: [] }));

      for (const id of [draft.id, "nothing", plain.id]) {
        expect(await service.related(id, 4)).toEqual([]);
      }
    });
  });

  describe("the author", () => {
    it("is the one which was written, or else admin", async () => {
      expect((await service.create(dto({ author: "Lan Anh" }))).author).toBe("Lan Anh");
      expect((await service.create(dto({ author: "" }))).author).toBe("admin");
    });

    it("is kept when an update leaves it out", async () => {
      const { id } = await service.create(dto({ author: "Lan Anh" }));

      expect(await service.update(id, dto())).toMatchObject({ author: "Lan Anh" });
      expect(await service.update(id, dto({ author: "" }))).toMatchObject({ author: "Lan Anh" });
      expect(await service.update(id, dto({ author: "Minh" }))).toMatchObject({ author: "Minh" });
    });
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
});
