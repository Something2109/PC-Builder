import { ArticleDtoSchema, slugify } from "@pc-builder/shared/article";

import ArticleModel from "@/models/article/Article.entity";

import { ArticleService } from "../services/article.service";
import { SEED_ARTICLES } from "./articles";

/**
 * Add the first articles of the site. An article whose slug is already used is left as it is, so
 * it can run again without taking back what the editors changed.
 * @param apply Save the articles. Without it, only tell what would happen.
 * @returns The titles of the articles.
 */
export async function seedArticles(model: typeof ArticleModel, apply: boolean) {
  const service = new ArticleService(model);
  const added: string[] = [];
  const kept: string[] = [];

  for (const article of SEED_ARTICLES) {
    if (await model.count({ where: { slug: slugify(article.title) } })) {
      kept.push(article.title);
      continue;
    }
    // Gives every block its id
    if (apply) await service.create(ArticleDtoSchema.parse(article));
    added.push(article.title);
  }
  return { added, kept };
}
