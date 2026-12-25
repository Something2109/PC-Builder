import * as GraphicCard from "@pc-builder/shared/part/product/GraphicCard";

import { SuffixDisplay } from "@/ui/Display";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<GraphicCard.Summary> = {
  length: ({ value }) => <SuffixDisplay suffix="mm">{value}</SuffixDisplay>,
  base_frequency: ({ value }) => <SuffixDisplay suffix="MHz">{value}</SuffixDisplay>,
  boost_frequency: ({ value }) => <SuffixDisplay suffix="MHz">{value}</SuffixDisplay>,
  minimum_psu: ({ value }) => value,
};

const Classes: Partial<Record<keyof GraphicCard.Summary, string>> = {
  length: "text-right tabular-nums",
  base_frequency: "text-right tabular-nums",
  boost_frequency: "text-right tabular-nums",
  minimum_psu: "text-right tabular-nums",
};

export default GenericSummaryCells(
  Components,
  GraphicCard.AttributeLabels,
  GraphicCard.Summary.keyof().options,
  Classes
);
