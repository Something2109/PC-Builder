import type { Metadata } from "next";

import { Products, Mapping, Product } from "@pc-builder/shared/part";
import { notFound } from "next/navigation";
import React, { Suspense } from "react";

import { PartArticles } from "@/features/article/PartArticles";
import CompareBar from "@/features/compare/components/CompareBar";
import CompareButton from "@/features/compare/components/CompareButton";
import { InfoTable } from "@/features/part/components/detail/InfoTable";
import { PartTable } from "@/features/part/components/detail/Part";
import { PartVariants, type PartVariant } from "@/features/part/components/detail/Variants";
import { getPart } from "@/features/part/server";
import PartOffers from "@/features/retail/components/PartOffers";
import { getLabels, getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";

type Params = Promise<{ part: Products; slug: string }>;
type DetailWithVariants = { variants?: PartVariant[] };

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { part, slug } = await params;
  const data = await getPart(part, slug);
  const [t, label] = await Promise.all([getT("catalog"), getLabels()]);
  if (!data) return { title: t("partNotFound") };

  const variants = (data as DetailWithVariants).variants;
  const canonicalSlug = variants?.[0]?.slug ?? slug;
  const product = label.inline(Product.Label[part]);
  const description = t("partMeta", { name: data.name, product });
  return {
    title: data.name,
    description,
    alternates: { canonical: `/part/${part}/${canonicalSlug}` },
    openGraph: {
      title: data.name,
      description,
      images: data.image_url ? [data.image_url] : undefined,
    },
  };
}

export default async function PartDetailPage({ params }: { params: Params }) {
  const { part, slug } = await params;

  const data = await getPart(part, slug);
  if (!data) return notFound();

  const [t, label] = await Promise.all([getT("catalog"), getLabels()]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{
          href: `/part/${part}`,
          label: t("backToList", { product: label.inline(Product.Label[part]) }),
        }}
        title={data.name}
      />

      {/* Two-Column Details Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column (Sticky Product Card) */}
        <div className="lg:col-span-1 lg:sticky lg:top-6">
          <PartTable
            defaultValue={data}
            hideName
            linkNames
            actions={<CompareButton part={{ id: data.id, name: data.name, slug, part }} />}
          />
        </div>

        {/* Right Column (Detailed Specs Tables) */}
        <div className="lg:col-span-2 space-y-6">
          <PartOffers partId={data.id} />
          <PartVariants
            part={part}
            currentId={data.id}
            variants={(data as DetailWithVariants).variants}
          />
          <div className="mb-4">
            <h2 className="text-xl font-bold tracking-tight text-text">{t("specifications")}</h2>
          </div>
          <div className="space-y-4">
            {Mapping.Info[part].map((info) => (
              <InfoTable key={info} info={info} defaultValue={data[info]} />
            ))}
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        <PartArticles part={part} />
      </Suspense>

      <CompareBar part={part} />
    </div>
  );
}
