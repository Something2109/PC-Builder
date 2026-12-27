import type { ArticleService } from "./article.service";

import { Logger } from "@nestjs/common";
import { ArticleDto, ArticleStatus, ContentName } from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";

import { describeOnMySQL, openTestDatabase } from "@/models/testing";

import { MongoArticle, moveArticles } from "../move-articles";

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
    (await service.list({ ...page, ...criteria })).map(({ title }) => title);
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
      expect((await service.list(page))[0]).not.toHaveProperty("content");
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

  it("opens the oldest articles by their id until they are saved, which gives them a slug", async () => {
    await service.create(dto({ title: "Old Article" }));
    await insert({ id: OLD_ID, title: "Old Article", status: ArticleStatus.Draft });

    const [listed] = await service.list({ ...page, status: ArticleStatus.Draft });
    expect(listed).toMatchObject({ id: OLD_ID, slug: OLD_ID });
    expect(await service.getByIdOrSlug(OLD_ID, true)).toMatchObject({ slug: OLD_ID });
    expect((await service.publish(OLD_ID))?.slug).toBe("old-article-1");
  });

  describe("moved from MongoDB", () => {
    const date = new Date("2025-02-12T10:00:00.000Z");
    const old = (values: Partial<MongoArticle> = {}): MongoArticle => ({
      ...dto(),
      ...{ _id: OLD_ID, slug: "old", author: "editor", views: 7 },
      ...{ createdAt: date, updatedAt: date, publishedAt: date },
      ...values,
    });

    it("only counts them until told to save", async () => {
      expect(await moveArticles(model, [old()], false)).toEqual({
        moved: 1,
        kept: 0,
        failed: [],
      });
      expect(await model.count()).toBe(0);
    });

    it("keeps their id, views and dates", async () => {
      await moveArticles(model, [old()], true);

      expect(await service.getByIdOrSlug(OLD_ID)).toMatchObject({
        ...dto(),
        ...{ id: OLD_ID, slug: "old", author: "editor", views: 7 },
        ...{ createdAt: date, updatedAt: date, publishedAt: date },
      });
    });

    it("takes the oldest ones, which miss most fields", async () => {
      const oldest = { _id: OLD_ID, title: "Oldest", standfirst: "First", status: null };
      await moveArticles(model, [oldest], true);

      expect(await service.getByIdOrSlug(OLD_ID, true)).toMatchObject({
        ...{ id: OLD_ID, slug: OLD_ID, title: "Oldest", author: "admin" },
        ...{ status: ArticleStatus.Draft, topic: [], part: [], content: [] },
        // The time in its id
        createdAt: new Date(parseInt(OLD_ID.slice(0, 8), 16) * 1000),
      });
    });

    it("can run again without taking back what was changed since", async () => {
      await moveArticles(model, [old()], true);
      await service.update(OLD_ID, dto({ title: "Changed" }));

      expect(await moveArticles(model, [old()], true)).toEqual({ moved: 0, kept: 1, failed: [] });
      expect(await titles()).toEqual(["Changed"]);
    });

    it("tells which ones could not be moved, and moves the others", async () => {
      await service.create(dto({ title: "Taken" }));
      const ids = ["a", "b", "c"].map((letter) => letter.repeat(24));

      const result = await moveArticles(
        model,
        [
          old({ _id: ids[0], slug: "taken" }),
          old({ _id: ids[1], title: undefined }),
          old({ _id: ids[2], slug: "free" }),
        ],
        true
      );

      expect(result).toMatchObject({ moved: 1, kept: 0 });
      expect(result.failed.map(({ id }) => id)).toEqual(ids.slice(0, 2));
      expect(await service.getByIdOrSlug("free")).toMatchObject({ id: ids[2] });
    });
  });
});
