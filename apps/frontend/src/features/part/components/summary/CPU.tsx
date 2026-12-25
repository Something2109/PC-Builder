import * as CPU from "@pc-builder/shared/part/product/CPU";

import { SuffixDisplay } from "@/ui/Display";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<CPU.Summary> = {
  socket: ({ value }) => value,
  total_cores: ({ value }) => value,
  total_threads: ({ value }) => value,
  base_frequency: ({ value }) => <SuffixDisplay suffix="GHz">{value}</SuffixDisplay>,
  turbo_frequency: ({ value }) => <SuffixDisplay suffix="GHz">{value}</SuffixDisplay>,
  tdp: ({ value }) => <SuffixDisplay suffix="W">{value}</SuffixDisplay>,
};

const Classes: Partial<Record<keyof CPU.Summary, string>> = {
  socket: "",
  total_cores: "text-center tabular-nums",
  total_threads: "text-center tabular-nums",
  base_frequency: "text-right tabular-nums",
  turbo_frequency: "text-right tabular-nums",
  tdp: "text-right tabular-nums",
};

export default GenericSummaryCells(
  Components,
  CPU.AttributeLabels,
  CPU.Summary.keyof().options,
  Classes
);
