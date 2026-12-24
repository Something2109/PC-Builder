import Part, { Products, Mapping, Product } from "@pc-builder/shared/part";
import { notFound } from "next/navigation";
import React from "react";

import { InfoTable } from "@/features/part/components/detail/InfoTable";
import { PartTable } from "@/features/part/components/detail/Part";
import { PageHeader } from "@/layout/Page";
import { getBackendUrl } from "@/utils/api";

export default async function PartDetailPage({
  params,
}: {
  params: Promise<{ part: Products; slug: string }>;
}) {
  const { part, slug } = await params;

  const response = await fetch(getBackendUrl(`/api/part/${part}/${slug}`));

  if (!response.ok) return notFound();

  const data = (await response.json()) as Part.Model;

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: `/part/${part}`, label: `Back to ${Product.Label[part]} Directory` }}
        title={data.name}
      />

      {/* Two-Column Details Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column (Sticky Product Card) */}
        <div className="lg:col-span-1 lg:sticky lg:top-24">
          <PartTable defaultValue={data} hideName />
        </div>

        {/* Right Column (Detailed Specs Tables) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="mb-4">
            <h2 className="text-xl font-bold tracking-tight text-text">
              Detailed Technical Specifications
            </h2>
          </div>
          <div className="space-y-4">
            {Mapping.Info[part].map((info) => (
              <InfoTable key={info} info={info} defaultValue={data[info]} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
