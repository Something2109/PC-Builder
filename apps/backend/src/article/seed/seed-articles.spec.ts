import type { ArticleService } from "../services/article.service";

import {
  ArticleDtoSchema,
  ArticleStatus,
  Content,
  MAX_TAG_LENGTH,
  MAX_TAGS,
  normalizeTag,
  slugify,
} from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";

import { describeOnMySQL, openTestDatabase } from "@/models/testing";

import { SEED_ARTICLES } from "./articles";
import { seedArticles } from "./seed-articles";

const texts = (contents: Content[]): string[] =>
  contents.flatMap((block) => {
    if (block.type === "image") return [block.src];
    if (block.type === "paragraph") return [block.content];
    return [...(block.type === "section" ? [block.title] : []), ...texts(block.content)];
  });

describe("The articles to seed", () => {
  it.each(SEED_ARTICLES.map((article) => [article.title, article] as const))(
    "%s: is a whole article of a page of the site",
    (_title, article) => {
      const { content, topic, part, tag } = ArticleDtoSchema.parse(article);

      // The pages of the frontend: /introduction and /guide
      expect(["introduction", "guide"]).toEqual(expect.arrayContaining(topic));
      expect(topic).toHaveLength(1);
      expect(Object.values(Products)).toEqual(expect.arrayContaining(part));
      expect(tag.length).toBeGreaterThan(0);
      expect(tag.length).toBeLessThanOrEqual(MAX_TAGS);
      expect(article.tag).toEqual(tag);
      expect(new Set(tag).size).toBe(tag.length);
      for (const value of tag) {
        expect(value).toBe(normalizeTag(value));
        expect(value.length).toBeLessThanOrEqual(MAX_TAG_LENGTH);
      }
      expect(content.length).toBeGreaterThan(2);
      for (const text of texts(content)) expect(text.trim()).not.toBe("");
    }
  );

  it("have different slugs", () => {
    const slugs = SEED_ARTICLES.map(({ title }) => slugify(title));
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("slugify", () => {
  it("keeps the đ of the Vietnamese words", () => {
    expect(slugify("Đổi nguồn được không?")).toBe("doi-nguon-duoc-khong");
  });
});

describeOnMySQL("seedArticles", () => {
  let close: () => Promise<void>;
  let model: any;
  let service: ArticleService;

  beforeAll(async () => {
    const database = await openTestDatabase();
    close = database.close;
    model = database.connection.models.article;
    const { ArticleService } = require("../services/article.service");
    service = new ArticleService(model);
  }, 60_000);

  beforeEach(() => model.destroy({ where: {} }));
  afterAll(() => close?.());

  const all = SEED_ARTICLES.map(({ title }) => title);

  it("only tells what it would add until told to save", async () => {
    expect(await seedArticles(model, false)).toEqual({ added: all, kept: [] });
    expect(await model.count()).toBe(0);
  });

  it("publishes the articles, and leaves them as they are when it runs again", async () => {
    await seedArticles(model, true);
    const { list: listed } = await service.list({ page: 1, limit: 50 });
    expect(listed.map(({ title }) => title).sort()).toEqual([...all].sort());

    const [{ id, slug }] = listed;
    const { title, standfirst, topic, part, tag, content } = (await service.getByIdOrSlug(slug))!;
    const changed = { standfirst: `${standfirst}!`, topic, part, tag, content };
    await service.update(id, { title, ...changed, status: ArticleStatus.Draft });

    expect(await seedArticles(model, true)).toEqual({ added: [], kept: all });
    expect(await model.count()).toBe(all.length);
    expect(await service.getByIdOrSlug(id, true)).toMatchObject({
      standfirst: changed.standfirst,
      status: ArticleStatus.Draft,
      tag,
    });
  });
});
