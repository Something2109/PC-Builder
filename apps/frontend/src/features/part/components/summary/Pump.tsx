import * as Pump from "@pc-builder/shared/part/product/Pump";

import { SuffixDisplay } from "@/ui/Display";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<Pump.Summary> = {
  form_factor: ({ value }) => value,
  head_pressure: ({ value }) => <SuffixDisplay suffix="m">{value}</SuffixDisplay>,
  flow_rate: ({ value }) => <SuffixDisplay suffix="L/h">{value}</SuffixDisplay>,
  power_connector: ({ value }) => value,
};

const Classes: Partial<Record<keyof Pump.Summary, string>> = {
  form_factor: "",
  head_pressure: "text-right tabular-nums",
  flow_rate: "text-right tabular-nums",
  power_connector: "",
};

export default GenericSummaryCells(
  Components,
  Pump.AttributeLabels,
  Pump.Summary.keyof().options,
  Classes
);
