import Part from "@pc-builder/shared/part";
import { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

import { RowWrapper } from "@/components/ui/Layout/FlexWrapper";
import { useT } from "@/i18n/client";
import { Label } from "@/i18n/Label";
import { Badge } from "@/ui/Badge";

import PartPicture from "../catalog/PartPicture";

type RowWithVariants = Part.BasicInfo & { variants?: number };

function PartNameCell({ row }: { row: RowWithVariants }) {
  const t = useT("part");
  const { slug, name, part, image_url, variants } = row;
  return (
    <Link href={`/part/${part}/${slug}`} className="block w-full max-w-full">
      <RowWrapper className="align-middle items-center font-bold">
        <PartPicture part={part} src={image_url ?? undefined} className="h-14 mr-2 shrink-0" />
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="line-clamp-2">{name}</span>
          {variants !== undefined && variants > 1 && (
            <Badge>{t("variantCount", { count: variants })}</Badge>
          )}
        </span>
      </RowWrapper>
    </Link>
  );
}

export const PartColumns: ColumnDef<Part.BasicInfo>[] = [
  {
    id: "name",
    header: () => <Label of={Part.Label.name} />,
    cell: ({ row }) => <PartNameCell row={row.original} />,
    meta: {
      className: "col-span-2 lg:min-w-52",
    },
  },
  {
    id: "brand",
    header: () => <Label of={Part.Label.brand} />,
    cell: ({ row }) => (
      <RowWrapper className="lg:max-w-full lg:overflow-hidden lg:truncate">
        <p className="lg:hidden text-text/70">
          <Label of={Part.Label.brand} />:
        </p>
        {row.original.brand}
      </RowWrapper>
    ),
    meta: {
      className: "lg:max-w-24 lg:truncate",
    },
  },
  {
    id: "series",
    header: () => <Label of={Part.Label.series} />,
    cell: ({ row }) =>
      row.original.series ? (
        <RowWrapper className="lg:max-w-full lg:overflow-hidden lg:truncate">
          <p className="lg:hidden text-text/70">
            <Label of={Part.Label.series} />:
          </p>
          {row.original.series}
        </RowWrapper>
      ) : null,
    meta: {
      className: "lg:max-w-28 lg:truncate",
    },
  },
];
