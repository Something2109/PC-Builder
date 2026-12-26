import { Products } from "@pc-builder/shared/part";
import Image from "next/image";
import Link from "next/link";
import React from "react";

import { brandHref, getBrands } from "@/features/brand/server";
import { getT } from "@/i18n/server";
import { SearchBar } from "@/layout/SearchBar";
import { SurfaceLink } from "@/ui/Surface";
import { getAvailableProducts, getTopicsWithArticles, hasSampleBuilds } from "@/utils/catalog";

const categories = [
  { part: Products.CPU, icon: "cpu", name: "cpu", text: "cpuText" },
  {
    part: Products.GRAPHIC_CARD,
    icon: "graphic_card",
    name: "graphicCard",
    text: "graphicCardText",
  },
  { part: Products.MAIN, icon: "mainboard", name: "mainboard", text: "mainboardText" },
  { part: Products.RAM, icon: "ram", name: "ram", text: "ramText" },
  { part: Products.SSD, icon: "ssd", name: "ssd", text: "ssdText" },
  { part: Products.PSU, icon: "psu", name: "psu", text: "psuText" },
  { part: Products.CASE, icon: "case", name: "case", text: "caseText" },
  { part: Products.COOLER, icon: "cooler", name: "cooler", text: "coolerText" },
] as const;

export default async function Page() {
  const [t, products, topics, hasSamples, brands] = await Promise.all([
    getT("home"),
    getAvailableProducts(),
    getTopicsWithArticles(),
    hasSampleBuilds(),
    // The rest of the page is still useful without them.
    getBrands().catch(() => []),
  ]);
  const hasGuides = topics.includes("guide");

  return (
    <div className="w-full space-y-16 py-8">
      {/* Hero Section */}
      <section className="relative text-center max-w-4xl mx-auto space-y-6 px-4">
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-none">
          {t("titleStart")} <span className="text-accent-link">{t("titleEnd")}</span>
        </h1>

        <p className="text-lg md:text-xl text-text/70 max-w-2xl mx-auto leading-relaxed">
          {t("intro")}
        </p>

        <div className="w-full max-w-2xl mx-auto pt-4">
          <SearchBar />
        </div>
      </section>

      {/* Main Call to Actions */}
      <section className="grid grid-cols-1 md:grid-flow-col md:auto-cols-fr gap-6 max-w-5xl mx-auto px-4">
        <SurfaceLink href="/build" className="p-8">
          <h3 className="text-xl font-bold mb-2 group-hover:text-accent-link transition-colors">
            {t("buildTitle")} &rarr;
          </h3>
          <p className="text-sm text-text/70 leading-relaxed">{t("buildText")}</p>
        </SurfaceLink>

        {hasSamples && (
          <SurfaceLink href="/build/samples" className="p-8">
            <h3 className="text-xl font-bold mb-2 group-hover:text-accent-link transition-colors">
              {t("samplesTitle")} &rarr;
            </h3>
            <p className="text-sm text-text/70 leading-relaxed">{t("samplesText")}</p>
          </SurfaceLink>
        )}

        <SurfaceLink href="/part" className="p-8">
          <h3 className="text-xl font-bold mb-2 group-hover:text-accent-link transition-colors">
            {t("partsTitle")} &rarr;
          </h3>
          <p className="text-sm text-text/70 leading-relaxed">{t("partsText")}</p>
        </SurfaceLink>

        {hasGuides && (
          <SurfaceLink href="/guide" className="p-8">
            <h3 className="text-xl font-bold mb-2 group-hover:text-accent-link transition-colors">
              {t("guidesTitle")} &rarr;
            </h3>
            <p className="text-sm text-text/70 leading-relaxed">{t("guidesText")}</p>
          </SurfaceLink>
        )}
      </section>

      {/* Hardware Categories Grid */}
      <section className="space-y-6 max-w-6xl mx-auto px-4">
        <div className="flex flex-row justify-between items-end">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">{t("categories")}</h2>
            <p className="text-sm text-text/70 mt-1">{t("categoriesText")}</p>
          </div>
          <Link
            href="/part"
            className="text-sm text-accent-link hover:text-accent-link font-semibold transition-colors"
          >
            {t("allParts")} &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories
            .filter((cat) => products.includes(cat.part))
            .map((cat) => (
              <SurfaceLink key={cat.part} href={`/part/${cat.part}`} className="flex flex-col">
                <div className="flex items-center gap-3 mb-3">
                  <div className="size-10 rounded-xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/10 transition-colors">
                    <Image
                      src={`/images/icons/${cat.icon}.png`}
                      alt={t(cat.name)}
                      width={24}
                      height={24}
                      className="dark:invert group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <h4 className="font-bold text-text group-hover:text-accent-link transition-colors">
                    {t(cat.name)}
                  </h4>
                </div>
                <p className="text-sm text-text/65 leading-normal mt-auto">{t(cat.text)}</p>
              </SurfaceLink>
            ))}
        </div>
      </section>

      {brands.length > 0 && (
        <section className="space-y-6 max-w-6xl mx-auto px-4">
          <div className="flex flex-wrap justify-between items-end gap-x-6 gap-y-2">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight">{t("brands")}</h2>
              <p className="text-sm text-text/70 mt-1">{t("brandsText")}</p>
            </div>
            <div className="flex gap-6 text-sm font-semibold text-accent-link">
              <Link href="/brand" className="hover:underline">
                {t("allBrands")} &rarr;
              </Link>
              <Link href="/shop" className="hover:underline">
                {t("shops")} &rarr;
              </Link>
            </div>
          </div>

          <ul className="flex flex-wrap gap-3">
            {brands.map(({ id, slug, name }) => (
              <li key={id}>
                <SurfaceLink href={brandHref(slug)} className="block px-5 py-3 font-semibold">
                  {name}
                </SurfaceLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
