/**
 * Copy the articles kept in MongoDB to MySQL, where the backend now reads them. Run it once,
 * after the migrations. MongoDB is not changed, and the articles which are already in MySQL are
 * left as they are.
 *
 * Usage: move-articles [--apply]
 *   --apply  Save the articles. Without it, only tell what would happen.
 */
import mongoose from "mongoose";
import { parseArgs } from "node:util";

import ArticleModel from "@/models/article/Article.entity";
import { Connection } from "@/models/Connection";

import { MongoArticle, moveArticles } from "../article/move-articles";
import { mongoUri } from "../utils/mongo-uri";

async function main() {
  const { values } = parseArgs({ options: { apply: { type: "boolean", default: false } } });
  Connection.options.logging = false;

  await mongoose.connect(mongoUri((key) => process.env[key]));
  const stored = mongoose.connection.collection("articles").find().sort({ _id: 1 });
  const { moved, kept, failed } = await moveArticles(
    ArticleModel,
    stored as unknown as AsyncIterable<MongoArticle>,
    values.apply
  );

  console.info(`${moved} articles to move, ${kept} already in MySQL, ${failed.length} refused`);
  for (const { id, reason } of failed) console.warn(`${id} is refused: ${reason}`);
  if (failed.length > 0) process.exitCode = 1;
  console.info(
    values.apply
      ? `Saved: MySQL now has ${await ArticleModel.count()} articles.`
      : "Nothing was saved. Use --apply to save the articles."
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => Promise.all([mongoose.disconnect(), Connection.close()]));
