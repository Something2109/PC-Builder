import * as RAM from "@pc-builder/shared/part/product/RAM";

import { SuffixDisplay } from "@/ui/Display";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<RAM.Summary> = {
  speed: ({ value }) => <SuffixDisplay suffix="MT/s">{value}</SuffixDisplay>,
  capacity: ({ value }) => <SuffixDisplay suffix="GB">{value}</SuffixDisplay>,
  form_factor: ({ value }) => value,
  interface: ({ value }) => value,
};

const Classes: Partial<Record<keyof RAM.Summary, string>> = {
  speed: "text-right tabular-nums",
  capacity: "text-right tabular-nums",
  form_factor: "",
  interface: "",
};

export default GenericSummaryCells(
  Components,
  RAM.AttributeLabels,
  RAM.Summary.keyof().options,
  Classes
);
