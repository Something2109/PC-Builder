"use client";

import Part from "@pc-builder/shared/part";

import { Button } from "@/ui/Button";

import { useCompare } from "../hooks/useCompare";
import { MAX_COMPARED } from "../utils/address";

/** Choose a part to compare from its own page. */
export default function CompareButton({
  part,
}: {
  part: Pick<Part.BasicInfo, "id" | "name" | "slug" | "part">;
}) {
  const { has, full, toggle } = useCompare(part.part);
  const chosen = has(part.id);

  let label = "Add to Compare";
  if (chosen) label = "Remove from Compare";
  else if (full) label = `Already ${MAX_COMPARED} Parts to Compare`;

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
