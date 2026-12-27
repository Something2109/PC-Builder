import type ArticleModel from "@/models/article/Article.entity";

import { Article, ArticleStatus } from "@pc-builder/shared/article";

/** An article as MongoDB kept it. The oldest ones miss most fields. */
export type MongoArticle = { _id: { toString(): string } } & {
  [key in keyof Omit<Article, "id">]?: Article[key] | null;
};

/** The first 8 digits of an id of MongoDB are the second it was made. */
const madeAt = (id: string) => new Date(parseInt(id.slice(0, 8), 16) * 1000);

/**
 * Copy the articles of MongoDB, with their ids, views and dates. It can run again: an article
 * which is already there is left as it is. One which cannot be copied does not stop the others.
 */
export async function moveArticles(
  model: typeof ArticleModel,
  articles: Iterable<MongoArticle> | AsyncIterable<MongoArticle>,
  apply: boolean
) {
  const result = { moved: 0, kept: 0, failed: [] as { id: string; reason: string }[] };

  for await (const article of articles) {
    const id = article._id.toString();
    if (await model.findByPk(id, { attributes: ["id"] })) {
      result.kept++;
      continue;
    }

    const { slug, title, standfirst } = article;
    const fail = (reason: string) => result.failed.push({ id, reason });
    if (typeof title !== "string" || typeof standfirst !== "string") {
      fail("it has no title or no standfirst");
      continue;
    }
    if (slug && (await model.findOne({ attributes: ["id"], where: { slug } }))) {
      fail(`another article has the slug ${slug}`);
      continue;
    }

    const createdAt = article.createdAt ?? madeAt(id);
    const row = {
      ...{ id, title, standfirst, createdAt },
      slug: slug || null,
      topic: article.topic ?? [],
      part: article.part ?? [],
      author: article.author ?? "admin",
      cover: article.cover ?? null,
      icon: article.icon ?? null,
      content: article.content ?? [],
      status: article.status ?? ArticleStatus.Draft,
      views: article.views ?? 0,
      publishedAt: article.publishedAt ?? null,
      updatedAt: article.updatedAt ?? createdAt,
    };
    try {
      // Unlike create, it keeps the date of the last change
      if (apply) await model.bulkCreate([row]);
      result.moved++;
    } catch (error) {
      fail((error as Error).message);
    }
  }
  return result;
}
