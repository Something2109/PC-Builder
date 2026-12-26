import type { Metadata } from "next";

import Part, { Product, Products } from "@pc-builder/shared/part";

import AddPartLink from "@/features/compare/components/AddPartLink";
import CompareView from "@/features/compare/components/CompareView";
import { MAX_COMPARED, MIN_COMPARED, parseSlugs } from "@/features/compare/utils/address";
import { compareParts } from "@/features/compare/utils/comparison";
import { getPart } from "@/features/part/server";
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

  const found = answers.filter((part): part is Part.Model => part !== null);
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
  const label = Product.Label[product];
  if (!label) return { title: "Page not found" };

  return {
    title:
      parts.length < MIN_COMPARED
        ? `Compare ${label}s`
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
  const label = Product.Label[product];

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: `/part/${product}`, label: `Back to ${label} Directory` }}
        title={`Compare ${label}s`}
        actions={
          parts.length >= MIN_COMPARED &&
          parts.length < MAX_COMPARED && (
            <AddPartLink product={product} parts={columns}>
              + Add another
            </AddPartLink>
          )
        }
      />

      {(unknown.length > 0 || tooMany) && (
        <Surface role="status" className="space-y-1 text-sm">
          {unknown.length > 0 && (
            <p className="wrap-anywhere">
              No {label} has this address, so it is left out: {unknown.join(", ")}
            </p>
          )}
          {tooMany && <p>Only the first {MAX_COMPARED} parts are compared.</p>}
        </Surface>
      )}

      {parts.length >= MIN_COMPARED ? (
        <CompareView product={product} parts={columns} groups={compareParts(product, parts)} />
      ) : (
        <Surface className="space-y-4 py-12 text-center">
          <div>
            <h2 className="text-xl font-bold">
              {parts.length === 0 ? "Nothing to compare yet" : "One more part is needed"}
            </h2>
            <p className="mt-2 text-muted">
              {parts.length === 0
                ? `Tick ${MIN_COMPARED} to ${MAX_COMPARED} parts in the list, then press Compare.`
                : `${parts[0].name} is alone here. Tick another part in the list to compare them.`}
            </p>
          </div>
          <AddPartLink product={product} parts={columns}>
            Choose parts
          </AddPartLink>
        </Surface>
      )}
    </div>
  );
}
