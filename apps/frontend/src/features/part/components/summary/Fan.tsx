import * as Fan from "@pc-builder/shared/part/product/Fan";

import { SuffixDisplay } from "@/ui/Display";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<Fan.Summary> = {
  form_factor: ({ value }) => value,
  speed: ({ value }) => <SuffixDisplay suffix="RPM">{value}</SuffixDisplay>,
  bearing: ({ value }) => value,
};

const Classes: Partial<Record<keyof Fan.Summary, string>> = {
  form_factor: "",
  speed: "text-right tabular-nums",
  bearing: "",
};

export default GenericSummaryCells(
  Components,
  Fan.AttributeLabels,
  Fan.Summary.keyof().options,
  Classes
);
