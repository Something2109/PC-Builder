import type { Metadata } from "next";

import * as API from "@pc-builder/shared/API";
import Part, { Product, Products } from "@pc-builder/shared/part";
import Link from "next/link";

import PartPanel from "@/features/part/components/catalog/PartPanel";
import { DatedProducts } from "@/features/part/components/utils/dated";
import { getLabels, getLocale, getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { SearchBar } from "@/layout/SearchBar";
import { RedirectButton } from "@/ui/Button";
import { getBackendUrl } from "@/utils/api";
import { getAvailableProducts } from "@/utils/catalog";

const PREVIEW_COUNT = 5;

/** The first parts of a product, the newest ones when the launch dates are known. */
async function getPreview(product: Products) {
  const query = new URLSearchParams({ limit: String(PREVIEW_COUNT) });
  if (DatedProducts.has(product)) {
    query.set("sort_key", "launch_date");
    query.set("sort_order", "desc");
  }

  const response = await fetch(getBackendUrl(`/api/part/${product}?${query}`));
  if (!response.ok) return { product, total: 0, list: [] };

  return { product, ...((await response.json()) as API.Payload<Part.Summary>) };
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("catalog");
  return { title: t("directory"), description: t("directoryMeta") };
}

export default async function DirectoryPage() {
  const [t, label, locale, brandText, shopText] = await Promise.all([
    getT("catalog"),
    getLabels(),
    getLocale(),
    getT("brand"),
    getT("shop"),
  ]);
  const products = await getAvailableProducts();
  const previews = (await Promise.all(products.map(getPreview))).filter(({ total }) => total > 0);
  const total = previews.reduce((sum, preview) => sum + preview.total, 0);

  return (
    <div className="w-full space-y-8">
      <PageHeader
        title={t("directory")}
        description={t("directoryText", { total, categories: previews.length })}
        actions={
          <div className="flex gap-3">
            <RedirectButton href="/brand">{brandText("brands")}</RedirectButton>
            <RedirectButton href="/shop">{shopText("shops")}</RedirectButton>
          </div>
        }
      />

      <div className="max-w-2xl">
        <SearchBar />
      </div>

      {previews.map(({ product, total, list }) => (
        <section key={product} className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-xl font-bold text-text">
              {label(Product.Label[product])}{" "}
              <span className="text-sm font-normal text-text/70">
                {total.toLocaleString(locale)}
              </span>
            </h2>
            <Link
              href={`/part/${product}`}
              className="shrink-0 text-sm font-semibold text-accent-link hover:underline"
            >
              {t("seeAll")}
              <span className="sr-only"> {label(Product.Label[product])}</span> &rarr;
            </Link>
          </div>
          <div className="flex gap-4 overflow-x-auto pt-1 pb-2 *:w-44 *:shrink-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:*:w-auto">
            {list.map((part) => (
              <PartPanel item={part} key={part.id} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
