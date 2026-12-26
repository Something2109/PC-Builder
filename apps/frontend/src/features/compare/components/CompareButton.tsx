"use client";

import Part from "@pc-builder/shared/part";

import { useT } from "@/i18n/client";
import { Button } from "@/ui/Button";

import { useCompare } from "../hooks/useCompare";
import { MAX_COMPARED } from "../utils/address";

/** Choose a part to compare from its own page. */
export default function CompareButton({
  part,
}: {
  part: Pick<Part.BasicInfo, "id" | "name" | "slug" | "part">;
}) {
  const t = useT("compare");
  const { has, full, toggle } = useCompare(part.part);
  const chosen = has(part.id);

  let label = t("add");
  if (chosen) label = t("removeFromCompare");
  else if (full) label = t("full", { max: MAX_COMPARED });

  return (
    <Button
      type="button"
      disabled={full && !chosen}
      onClick={() => toggle(part)}
      className="w-full"
    >
      {label}
    </Button>
  );
}
