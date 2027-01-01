"use client";

import Part, { Infos, Product } from "@pc-builder/shared/part";
import { Reference } from "@pc-builder/shared/part/brand";
import { Roles } from "@pc-builder/shared/user";
import Link from "next/link";
import { createContext, ReactNode, useContext } from "react";

import { Guard } from "@/features/auth";
import { brandHref, seriesHref } from "@/features/brand/address";
import AddToBuildButton from "@/features/build/components/AddToBuildButton";
import { useLocale, useT } from "@/i18n/client";
import { Label } from "@/i18n/Label";
import { Badge } from "@/ui/Badge";
import { RedirectButton } from "@/ui/Button";
import { mergeClass } from "@/ui/mergeClass";
import { Surface } from "@/ui/Surface";
import { formatLaunchDate } from "@/utils/date";

import PartPicture from "../catalog/PartPicture";
import { InfoComponent, InfoComponentObject } from "../utils/Table";

function LaunchDate({ defaultValue }: { defaultValue?: string | Date }) {
  const locale = useLocale();
  return defaultValue ? formatLaunchDate(defaultValue, locale) : null;
}

type NameLinks = { brand?: string; series?: string };

const LinksContext = createContext<NameLinks>({});

function LinkedName({ of, value }: { of: keyof NameLinks; value?: Reference }) {
  const href = useContext(LinksContext)[of];
  if (!href || !value) return value?.name;

  return (
    <Link href={href} className="font-semibold text-accent-link hover:underline">
      {value.name}
    </Link>
  );
}

const Components: InfoComponentObject<
  Omit<
    Part.Detail,
    "id" | "part" | "name" | "slug" | "url" | "image_url" | "variants" | "variant_group" | Infos
  >
> = {
  code_name: ({ defaultValue: value }) => value,
  brand: ({ defaultValue: value }) => <LinkedName of="brand" value={value} />,
  series: ({ defaultValue: value }) => <LinkedName of="series" value={value} />,
  launch_date: LaunchDate,
};

const PartInfo = InfoComponent(Components, Part.Label);

export function PartTable({
  defaultValue,
  className,
  hideName,
  actions,
  linkNames,
}: {
  defaultValue: Part.Detail;
  className?: string;
  /** When the page already has the name as its title. */
  hideName?: boolean;
  /** More buttons, below the one of the build. */
  actions?: ReactNode;
  /** Lead to the pages of the brand and of the series. */
  linkNames?: boolean;
}) {
  const t = useT("part");
  const { slug, part, url, brand, series } = defaultValue;
  const links: NameLinks = {};
  if (linkNames && brand?.slug) {
    links.brand = brandHref(brand.slug);
    if (series?.slug) links.series = seriesHref(brand.slug, series.slug);
  }

  return (
    <Surface className={mergeClass("flex flex-col items-center", className)}>
      {/* Product Image */}
      <div className="relative aspect-square w-full max-w-50 rounded-2xl overflow-hidden flex items-center justify-center mb-5">
        <PartPicture
          part={part ?? "default"}
          src={defaultValue.image_url ?? undefined}
          className="min-h-full min-w-full object-contain"
        />
      </div>

      {/* Product Category Badge */}
      <Badge>
        <Label of={Product.Label[part as Product.Name]} />
      </Badge>

      {/* Product Name */}
      {!hideName && (
        <h2 className="text-xl font-extrabold tracking-tight text-text mb-4 text-center leading-snug">
          {defaultValue.name}
        </h2>
      )}

      {/* Specifications Summary */}
      <div className="w-full text-left">
        <LinksContext value={links}>
          <PartInfo defaultValue={defaultValue} />
        </LinksContext>
      </div>

      {/* Action Buttons */}
      <div className="w-full space-y-2 mt-6">
        <AddToBuildButton part={defaultValue} />
        {actions}

        {url ? (
          <RedirectButton href={url} target="_blank" rel="noopener noreferrer" className="w-full">
            {t("visitBrand")} &rarr;
          </RedirectButton>
        ) : null}

        <Guard roles={Roles.ADMIN}>
          <RedirectButton href={`/part/${part}/${slug}/edit`} className="w-full">
            Edit Component Details
          </RedirectButton>
        </Guard>
      </div>
    </Surface>
  );
}
