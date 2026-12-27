import { Product, Products } from "@pc-builder/shared/part";

import { getLabels, getT } from "@/i18n/server";

import { ArticleSection } from "./ArticleSection";
import { getPartArticles } from "./server";

/** The articles about a kind of part. */
export async function PartArticles({ part }: Readonly<{ part: Products }>) {
  const [t, label, articles] = await Promise.all([
    getT("catalog"),
    getLabels(),
    getPartArticles(part),
  ]);

  return (
    <ArticleSection
      title={t("articlesAbout", { product: label.inline(Product.Label[part]) })}
      articles={articles}
    />
  );
}
