import type { Metadata } from "next";

import { Product } from "@pc-builder/shared/part";
import { shopName } from "@pc-builder/shared/retailer/shops";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReactNode } from "react";

import SeriesList from "@/features/brand/components/SeriesList";
import { brandHref, getBrand, getCheapest, kindHref, sumKinds } from "@/features/brand/server";
import OfferRows from "@/features/retail/components/OfferRows";
import { getLabels, getLocale, getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { Surface } from "@/ui/Surface";
import { formatDate } from "@/utils/date";

type Params = Promise<{ slug: string }>;

const CHEAPEST_COUNT = 10;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const [t, brand] = await Promise.all([getT("brand"), getBrand(slug)]);
  if (!brand) return { title: (await getT("catalog"))("pageNotFound") };

  return {
    title: t("brandTitle", { brand: brand.name }),
    description: t("brandMeta", { brand: brand.name }),
    alternates: { canonical: brandHref(brand.slug) },
    ...(brand.kinds.length === 0 && { robots: { index: false } }),
  };
}

function Section({
  title,
  text,
  children,
}: Readonly<{ title: string; text?: string; children: ReactNode }>) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        {text && <p className="text-sm text-text/70">{text}</p>}
      </div>
      {children}
    </section>
  );
}

export default async function BrandPage({ params }: { params: Params }) {
  const { slug } = await params;
  const brand = await getBrand(slug);
  if (!brand) return notFound();

  const { id, name, kinds, series } = brand;
  const { total, inStock } = sumKinds(kinds);
  const [t, label, locale, cheapest] = await Promise.all([
    getT("brand"),
    getLabels(),
    getLocale(),
    inStock > 0 ? getCheapest(id, CHEAPEST_COUNT) : [],
  ]);

  return (
    <div className="w-full space-y-8">
      <PageHeader
        back={{ href: "/brand", label: t("backToBrands") }}
        title={name}
        description={
          total === 0
            ? t("noParts", { brand: name })
            : [
                t("partCount", { count: total }),
                t("kindCount", { count: kinds.length }),
                inStock > 0 ? t("inStockCount", { count: inStock }) : t("noneInStock"),
              ].join(" · ")
        }
      />

      {kinds.length > 0 && (
        <Section title={t("kinds")}>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kinds.map((kind) => (
              <li key={kind.part}>
                <Surface className="h-full p-4">
                  <Link
                    href={kindHref(kind.part, { brand: id })}
                    className="font-bold hover:text-accent-link"
                  >
                    {label(Product.Label[kind.part])}{" "}
                    <span className="font-normal text-text/70">
                      {kind.total.toLocaleString(locale)}
                    </span>
                  </Link>
                  <p className="mt-1 text-sm text-text/65">
                    {kind.inStock > 0 ? (
                      <Link
                        href={kindHref(kind.part, { brand: id, inStock: true })}
                        className="font-semibold text-accent-link hover:underline"
                      >
                        {t("seeInStock", { count: kind.inStock })}
                      </Link>
                    ) : (
                      t("noneInStock")
                    )}
                  </p>
                </Surface>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {total > 0 && (
        <Section title={t("inStock")} text={cheapest?.length ? t("inStockText") : undefined}>
          {cheapest?.length ? (
            <OfferRows
              rows={cheapest.map(({ part, offer }) => ({
                ...{ id: part.id, name: part.name, href: `/part/${part.part}/${part.slug}` },
                ...{ price: offer.price, link: offer.link, title: offer.name },
                details: label(Product.Label[part.part]),
                note: `${shopName(offer.retailer)} · ${formatDate(offer.updatedAt, locale)}`,
              }))}
            />
          ) : (
            <p className="text-text/70">{cheapest ? t("nothingInStock") : t("pricesFailed")}</p>
          )}
        </Section>
      )}

      {series.length > 0 && (
        <Section title={t("series")} text={t("seriesText")}>
          <SeriesList brand={brand.slug} series={series} />
        </Section>
      )}
    </div>
  );
}
