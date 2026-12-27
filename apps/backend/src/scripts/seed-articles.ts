/**
 * Add the first articles of the site (`src/article/seed/articles.ts`), already published. The
 * ones which are in the database are left as they are.
 *
 * Usage: seed-articles [--apply]
 *   --apply  Save the articles. Without it, only tell what would happen.
 */
import { parseArgs } from "node:util";

import ArticleModel from "@/models/article/Article.entity";
import { Connection } from "@/models/Connection";

import { seedArticles } from "../article/seed/seed-articles";

import "reflect-metadata";

async function main() {
  const { values } = parseArgs({ options: { apply: { type: "boolean", default: false } } });
  Connection.options.logging = false;

  const { added, kept } = await seedArticles(ArticleModel, values.apply);

  for (const title of added) console.info(`+ ${title}`);
  console.info(`${added.length} articles to add, ${kept.length} already in the database`);
  console.info(values.apply ? "Saved." : "Nothing was saved. Use --apply to save the articles.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Connection.close());
