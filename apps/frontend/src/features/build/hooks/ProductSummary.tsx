import * as API from "@pc-builder/shared/API";
import Part, { Products } from "@pc-builder/shared/part";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import axiosInstance from "@/lib/axios";
import { countPages, DEFAULT_PAGE_SIZE, pageHref, parsePositive } from "@/utils/paging";

import { useBuildContext } from "./BuildContext";

/** In the URL when the incompatible parts show too. */
const SHOW_ALL = "show_all";

/** The parts to choose from. The filters, the order and the page are in the URL. */
function useProductSummary(product: Products) {
  const { list } = useBuildContext();
  const router = useRouter();
  const search = useSearchParams();

  const pathname = `/build/${product}`;
  const page = parsePositive(search.get("page"), 1);
  const includeBuild = !search.has(SHOW_ALL);

  const params = new URLSearchParams(search);
  ["page", "limit", SHOW_ALL].forEach((key) => params.delete(key));
  const query = params.toString();

  const getHref = (target: number, filters = query, compatible = includeBuild) => {
    const next = new URLSearchParams(filters);
    if (!compatible) next.set(SHOW_ALL, "1");
    return pageHref(pathname, next, target);
  };

  const setParams = (values: FormData | URLSearchParams) => {
    const next = new URLSearchParams();
    values.forEach((value, key) => {
      if (typeof value === "string" && value.trim() !== "") next.append(key, value);
    });
    router.push(getHref(1, next.toString()));
  };

  const {
    data = null,
    isLoading: loading,
    isPlaceholderData,
    refetch,
  } = useQuery<API.Payload<Part.Summary> | null>({
    queryKey: ["productSummary", product, query, page, includeBuild, list],
    queryFn: async () => {
      try {
        const response = await axiosInstance.post<API.Payload<Part.Summary>>(
          `/build/${product}?${query}&page=${page}`,
          includeBuild ? list : undefined
        );
        return response.data;
      } catch (err) {
        console.error(err);
        return null;
      }
    },
    placeholderData: (previousData) => previousData,
  });

  // An address past the end, as after choosing a part which leaves fewer compatible ones.
  const lastPage = data && !isPlaceholderData ? countPages(data.total, DEFAULT_PAGE_SIZE) : page;
  const lastHref = page > lastPage ? getHref(lastPage) : undefined;
  useEffect(() => {
    if (lastHref) router.replace(lastHref);
  }, [lastHref, router]);

  return {
    loading,
    data,
    params,
    page,
    includeBuild,
    getHref: (target: number) => getHref(target),
    setParams,
    setIncludeBuild: (compatible: boolean) => router.push(getHref(1, query, compatible)),
    refetch: () => void refetch(),
  };
}

export default useProductSummary;
