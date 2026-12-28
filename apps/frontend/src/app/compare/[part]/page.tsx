import type { Metadata } from "next";

import Part, { Product, Products } from "@pc-builder/shared/part";

import AddPartLink from "@/features/compare/components/AddPartLink";
import CompareView from "@/features/compare/components/CompareView";
import { MAX_COMPARED, MIN_COMPARED, parseSlugs } from "@/features/compare/utils/address";
import { compareParts } from "@/features/compare/utils/comparison";
import { getPart } from "@/features/part/server";
import { getLabels, getLocale, getT } from "@/i18n/server";
import { PageHeader } from "@/layout/Page";
import { Surface } from "@/ui/Surface";

type Props = {
  params: Promise<{ part: Products }>;
  searchParams: Promise<{ parts?: string | string[] }>;
};

async function load({ params, searchParams }: Props) {
  const { part: product } = await params;
  const slugs = parseSlugs((await searchParams).parts);
  const asked = slugs.slice(0, MAX_COMPARED);
  // The backend only finds the parts of this kind.
  const answers = await Promise.all(asked.map((slug) => getPart(product, slug)));

  const found = answers.filter((part): part is Part.Detail => part !== null);
  return {
    product,
    // An address can name a part twice, by its slug and by its id.
    parts: [...new Map(found.map((part) => [part.id, part])).values()],
    unknown: asked.filter((_, index) => answers[index] === null),
    tooMany: slugs.length > MAX_COMPARED,
  };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { product, parts } = await load(props);
  const [t, label] = await Promise.all([getT("catalog"), getLabels()]);
  if (!Product.Label[product]) return { title: t("pageNotFound") };

  return {
    title:
      parts.length < MIN_COMPARED
        ? t("compare", { products: label.plural(Product.Label[product]) })
        : parts.map(({ name }) => name).join(" vs "),
    // There are far too many pairs for the search engines.
    robots: { index: false },
  };
}

export default async function ComparePage(props: Props) {
  const { product, parts, unknown, tooMany } = await load(props);
  // The backend also finds a part by its id.
  const columns = parts.map(({ id, name, slug, image_url }) => ({
    id,
    name,
    slug: slug ?? id,
    image_url,
  }));
  const [t, label, locale] = await Promise.all([getT("catalog"), getLabels(), getLocale()]);
  const words = { t: await getT("compare"), label, locale };
  const name = label.inline(Product.Label[product]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: `/part/${product}`, label: t("backToList", { product: name }) }}
        title={t("compare", { products: label.plural(Product.Label[product]) })}
        actions={
          parts.length >= MIN_COMPARED &&
          parts.length < MAX_COMPARED && (
            <AddPartLink product={product} parts={columns}>
              {t("addAnother")}
            </AddPartLink>
          )
        }
      />

      {(unknown.length > 0 || tooMany) && (
        <Surface role="status" className="space-y-1 text-sm">
          {unknown.length > 0 && (
            <p className="wrap-anywhere">
              {t("leftOut", { product: name, parts: unknown.join(", ") })}
            </p>
          )}
          {tooMany && <p>{t("tooMany", { max: MAX_COMPARED })}</p>}
        </Surface>
      )}

      {parts.length >= MIN_COMPARED ? (
        <CompareView
          product={product}
          parts={columns}
          groups={compareParts(product, parts, words)}
        />
      ) : (
        <Surface className="space-y-4 py-12 text-center">
          <div>
            <h2 className="text-xl font-bold">
              {parts.length === 0 ? t("nothingToCompare") : t("oneMore")}
            </h2>
            <p className="mt-2 text-muted">
              {parts.length === 0
                ? t("nothingToCompareText", { min: MIN_COMPARED, max: MAX_COMPARED })
                : t("oneMoreText", { name: parts[0].name })}
            </p>
          </div>
          <AddPartLink product={product} parts={columns}>
            {t("chooseParts")}
          </AddPartLink>
        </Surface>
      )}
    </div>
  );
}
