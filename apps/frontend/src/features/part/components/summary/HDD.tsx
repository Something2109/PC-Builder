import * as HDD from "@pc-builder/shared/part/product/HDD";

import { SuffixDisplay } from "@/ui/Display";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<HDD.Summary> = {
  capacity: ({ value }) => <SuffixDisplay suffix="GB">{value}</SuffixDisplay>,
  form_factor: ({ value }) => value,
  interface: ({ value }) => value,
  read_speed: ({ value }) => <SuffixDisplay suffix="MB/s">{value}</SuffixDisplay>,
  write_speed: ({ value }) => <SuffixDisplay suffix="MB/s">{value}</SuffixDisplay>,
};

const Classes: Partial<Record<keyof HDD.Summary, string>> = {
  capacity: "text-right tabular-nums",
  read_speed: "text-right tabular-nums",
  write_speed: "text-right tabular-nums",
  form_factor: "",
  interface: "",
};

export default GenericSummaryCells(
  Components,
  HDD.AttributeLabels,
  HDD.Summary.keyof().options,
  Classes
);
