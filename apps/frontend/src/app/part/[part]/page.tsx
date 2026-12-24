import { Product } from "@pc-builder/shared/part";
import { Roles } from "@pc-builder/shared/user";
import { notFound } from "next/navigation";

import { ServerTablePagination } from "@/components/ui/Table";
import { Guard } from "@/features/auth";
import { FilterBar } from "@/features/part/components/filter/FilterBar";
import { LinkSortSelect } from "@/features/part/components/filter/SortSelect";
import SummaryTable from "@/features/part/components/summary/SummaryTable";
import { PageHeader, SidebarLayout } from "@/layout/Page";
import { PrimaryLink } from "@/ui/Button";
import { getBackendUrl } from "@/utils/api";

export default async function PartListPage({
  params,
  searchParams,
}: {
  params: Promise<{ part: Product.Name }>;
  searchParams: Promise<Record<string, string | string[]>>;
}) {
  const { part } = await params;
  const { part: _, ...query } = await searchParams;

  const queryEntries = Object.entries(query).reduce((acc, [key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((v) => acc.push([key, v]));
      return acc;
    }

    acc.push([key, value]);
    return acc;
  }, [] as string[][]);
  const options = new URLSearchParams(queryEntries);

  const response = await fetch(getBackendUrl(`/api/part/${part}?${options}`));
  if (!response.ok) return notFound();

  const data = await response.json();

  const page = options.get("page") ?? "1";
  const limit = options.get("limit") ?? process.env.PageSize ?? "10";
  options.delete("page");
  const sortQuery = options.toString();
  options.delete("limit");

  return (
    <div className="w-full space-y-6">
      <PageHeader
        back={{ href: "/part", label: "Back to Hardware Directory" }}
        title={`${Product.Label[part]} Directory`}
        description={`Explore the specifications of every ${Product.Label[part]}.`}
        actions={
          <Guard roles={Roles.ADMIN}>
            <PrimaryLink href={`/part/${part}/new`}>+ Add New {Product.Label[part]}</PrimaryLink>
          </Guard>
        }
      />

      <SidebarLayout
        title="Filters"
        sidebar={<FilterBar className="w-full" part={part} context={options} />}
      >
        {/* Results Summary Bar */}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <span className="text-sm font-semibold text-text/65">
            Showing {data.total} item{data.total !== 1 ? "s" : ""}
          </span>
          <LinkSortSelect part={part} query={sortQuery} />
        </div>

        {/* Part List Table */}
        <SummaryTable part={part} data={data.list} />

        {/* Pagination */}
        <ServerTablePagination
          path={`/part/${part}?${options.toString()}`}
          page={Number(page)}
          pageSize={Number(limit)}
          total={data.total}
          totalPages={Math.ceil(data.total / Number(limit))}
          entryLabel="items"
        />
      </SidebarLayout>
    </div>
  );
}
