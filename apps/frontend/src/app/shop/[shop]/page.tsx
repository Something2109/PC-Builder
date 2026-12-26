import type { Metadata } from "next";

import { Product } from "@pc-builder/shared/part";
import { notFound, redirect } from "next/navigation";

import { ServerTablePagination } from "@/components/ui/Table";
import OfferRows from "@/features/retail/components/OfferRows";
import { getShop, getShopParts } from "@/features/shop/server";
import { shopHref, siteOf } from "@/features/shop/utils";
import { getLabels, getLocale, getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { RedirectButton } from "@/ui/Button";
import { LinkTabs } from "@/ui/LinkTabs";
import { formatDate } from "@/utils/date";
import {
  countPages,
  DEFAULT_PAGE_SIZE,
  pageHref,
  parsePositive,
  toSearchParams,
} from "@/utils/paging";

type Params = Promise<{ shop: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The most the server gives at once. */
const MAX_PAGE_SIZE = 100;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const shop = await getShop((await params).shop);
  if (!shop) return { title: (await getT("catalog"))("pageNotFound") };

  const t = await getT("shop");
  return {
    title: t("shopTitle", { shop: shop.name }),
    description: t("shopMeta", { shop: shop.name }),
    alternates: { canonical: shopHref(shop.id) },
    ...(shop.total === 0 && { robots: { index: false } }),
  };
}

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const shop = await getShop((await params).shop);
  if (!shop) return notFound();

  const [t, label, locale] = await Promise.all([getT("shop"), getLabels(), getLocale()]);
  const { id, name, kinds } = shop;

  const options = toSearchParams(await searchParams);
  const kind = kinds.find(({ part }) => part === options.get("part"));
  const page = parsePositive(options.get("page"), 1);
  const limit = Math.min(parsePositive(options.get("limit"), DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);

  const pathname = shopHref(id);
  const queryOf = (part?: string) => (part ? `part=${part}` : "");
  const query = queryOf(kind?.part);

  const list = new URLSearchParams(query);
  list.set("page", String(page));
  list.set("limit", String(limit));
  const parts = await getShopParts(id, list);
  if (!parts) return notFound();

  const lastPage = countPages(parts.total, limit);
  if (page > lastPage) redirect(pageHref(pathname, query, lastPage, limit));

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: "/shop", label: t("backToShops") }}
        title={name}
        description={
          shop.updatedAt &&
          [
            t("partCount", { count: shop.total }),
            t("readOn", { date: formatDate(shop.updatedAt, locale) }),
          ].join(" · ")
        }
        actions={
          <RedirectButton href={shop.website} target="_blank" rel="noopener noreferrer nofollow">
            {t("visit", { site: siteOf(shop) })} &rarr;
          </RedirectButton>
        }
      />
      <p className="max-w-3xl text-sm text-text/70">
        {shop.total > 0 ? t("honest", { shop: name }) : t("empty", { shop: name })}
      </p>

      {kinds.length > 1 && (
        <LinkTabs
          label={t("kindsLabel")}
          tabs={[
            { href: pathname, text: t("all"), count: shop.total, current: !kind },
            ...kinds.map((other) => ({
              href: pageHref(pathname, queryOf(other.part), 1),
              text: label(Product.Label[other.part]),
              count: other.total,
              current: other === kind,
            })),
          ]}
        />
      )}

      {parts.total > 0 && (
        <>
          <OfferRows
            rows={parts.data.map(({ part, name: title, price, link, updatedAt, ...sold }) => ({
              ...{ id: part.id, name: part.name, href: `/part/${part.part}/${part.slug}` },
              ...{ price, link, title },
              details: [
                label(Product.Label[part.part]),
                t("priceOf", { date: formatDate(updatedAt, locale) }),
              ].join(" · "),
              // One shop alone is not the cheapest of anything.
              note:
                sold.shops < 2 ? undefined : sold.cheapest ? (
                  <span className="font-semibold text-success">
                    {t("cheapestOf", { count: sold.shops })}
                  </span>
                ) : (
                  t("soldBy", { count: sold.shops })
                ),
            }))}
          />
          <ServerTablePagination
            pathname={pathname}
            query={query}
            page={page}
            pageSize={limit}
            total={parts.total}
            entryLabel={t("items")}
          />
        </>
      )}
    </div>
  );
}
