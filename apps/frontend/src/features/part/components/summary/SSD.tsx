import * as SSD from "@pc-builder/shared/part/product/SSD";

import { SuffixDisplay } from "@/ui/Display";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<SSD.Summary> = {
  capacity: ({ value }) => <SuffixDisplay suffix="GB">{value}</SuffixDisplay>,
  read_speed: ({ value }) => <SuffixDisplay suffix="MB/s">{value}</SuffixDisplay>,
  write_speed: ({ value }) => <SuffixDisplay suffix="MB/s">{value}</SuffixDisplay>,
  form_factor: ({ value }) => value,
  interface: ({ value }) => value,
};

const Classes: Partial<Record<keyof SSD.Summary, string>> = {
  capacity: "text-right tabular-nums",
  read_speed: "text-right tabular-nums",
  write_speed: "text-right tabular-nums",
  form_factor: "",
  interface: "",
};

export default GenericSummaryCells(
  Components,
  SSD.AttributeLabels,
  SSD.Summary.keyof().options,
  Classes
);
