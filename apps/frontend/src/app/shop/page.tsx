import type { Metadata } from "next";

import Link from "next/link";

import { getShops } from "@/features/shop/server";
import { shopHref, siteOf } from "@/features/shop/utils";
import { getLocale, getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { Surface } from "@/ui/Surface";
import { formatDate } from "@/utils/date";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT("shop");
  return {
    title: t("shops"),
    description: t("shopsText"),
    alternates: { canonical: "/shop" },
  };
}

export default async function ShopsPage() {
  const [t, locale, shops] = await Promise.all([getT("shop"), getLocale(), getShops()]);

  return (
    <div className="w-full space-y-8">
      <PageHeader title={t("shops")} description={t("shopsText")} />

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shops.map((shop) => (
          <li key={shop.id}>
            <Surface className="flex h-full flex-col gap-2">
              <h2 className="text-xl font-bold">
                <Link href={shopHref(shop.id)} className="hover:text-accent-link">
                  {shop.name}
                </Link>
              </h2>
              {shop.updatedAt ? (
                <p className="text-sm text-text/70">
                  <Link
                    href={shopHref(shop.id)}
                    className="font-semibold text-accent-link hover:underline"
                  >
                    {t("partCount", { count: shop.total })}
                  </Link>
                  <br />
                  {t("readOn", { date: formatDate(shop.updatedAt, locale) })}
                </p>
              ) : (
                <p className="text-sm text-text/70">{t("noPrices")}</p>
              )}
              <a
                href={shop.website}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="mt-auto w-fit text-sm text-text/70 hover:text-accent-link hover:underline"
              >
                {siteOf(shop)}
              </a>
            </Surface>
          </li>
        ))}
      </ul>
    </div>
  );
}
