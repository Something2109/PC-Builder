import Part from "@pc-builder/shared/part";
import { notFound } from "next/navigation";

import { ServerTablePagination } from "@/components/ui/Table";
import PartPanel from "@/features/part/components/catalog/PartPanel";
import { PageHeader } from "@/layout/Page";
import { SearchBar } from "@/layout/SearchBar";
import { getBackendUrl } from "@/utils/api";

export default async function Page({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ [key: string]: string }>;
}>) {
  const query = await searchParams;
  const search = query["q"] ?? "";
  const page = query["page"] ?? "1";
  const limit = query["limit"] ?? process.env.PageSize ?? "10";

  const params = new URLSearchParams(query);

  const response = await fetch(getBackendUrl(`/api/part?${params.toString()}`));

  if (!response.ok) return notFound();

  const data = (await response.json()) as {
    total: number;
    list: Part.BasicInfo[];
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title={search ? `Results for “${search}”` : "Search"}
        description={`${data.total.toLocaleString("en")} result${data.total === 1 ? "" : "s"}`}
      />
      <div className="max-w-2xl">
        <SearchBar q={search} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-5">
        {data.list.map((item) => (
          <PartPanel item={item} key={item.id} />
        ))}
      </div>
      <ServerTablePagination
        path={`/search?q=${search}`}
        page={Number(page)}
        pageSize={Number(limit)}
        total={data.total}
        totalPages={Math.ceil(data.total / Number(limit))}
        entryLabel="results"
      />
    </div>
  );
}
