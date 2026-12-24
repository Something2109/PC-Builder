import * as Cooler from "@pc-builder/shared/part/product/Cooler";

import { SuffixDisplay } from "@/ui/Display";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<Cooler.Summary> = {
  socket: ({ value }) => value?.join(", "),
  cpu_plate: ({ value }) => value,
  height: ({ value }) => <SuffixDisplay suffix="mm">{value}</SuffixDisplay>,
};

const Classes: Partial<Record<keyof Cooler.Summary, string>> = {
  socket: "",
  cpu_plate: "",
  height: "text-right tabular-nums",
};

export default GenericSummaryCells(
  Components,
  Cooler.AttributeLabels,
  Cooler.Summary.keyof().options,
  Classes
);
