import * as PSU from "@pc-builder/shared/part/product/PSU";

import { SuffixDisplay } from "@/ui/Display";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<PSU.Summary> = {
  wattage: ({ value }) => <SuffixDisplay suffix="W">{value}</SuffixDisplay>,
  efficiency: ({ value }) => value,
  form_factor: ({ value }) => value,
  modular: ({ value }) => value,
};

const Classes: Partial<Record<keyof PSU.Summary, string>> = {
  wattage: "text-right tabular-nums",
  efficiency: "",
  form_factor: "",
  modular: "",
};

export default GenericSummaryCells(
  Components,
  PSU.AttributeLabels,
  PSU.Summary.keyof().options,
  Classes
);
