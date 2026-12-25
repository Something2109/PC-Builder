import * as GPU from "@pc-builder/shared/part/product/GPU";

import { SuffixDisplay } from "@/ui/Display";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<GPU.Summary> = {
  core_count: ({ value }) => value,
  base_frequency: ({ value }) => <SuffixDisplay suffix="MHz">{value}</SuffixDisplay>,
  boost_frequency: ({ value }) => <SuffixDisplay suffix="MHz">{value}</SuffixDisplay>,
  memory_size: ({ value }) => <SuffixDisplay suffix="GB">{value}</SuffixDisplay>,
  tdp: ({ value }) => <SuffixDisplay suffix="W">{value}</SuffixDisplay>,
};

const Classes: Partial<Record<keyof GPU.Summary, string>> = {
  core_count: "text-center tabular-nums",
  base_frequency: "text-right tabular-nums",
  boost_frequency: "text-right tabular-nums",
  memory_size: "text-right tabular-nums",
  tdp: "text-right tabular-nums",
};

export default GenericSummaryCells(
  Components,
  GPU.AttributeLabels,
  GPU.Summary.keyof().options,
  Classes
);
