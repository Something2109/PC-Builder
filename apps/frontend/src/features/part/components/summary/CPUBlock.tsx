import * as CPUBlock from "@pc-builder/shared/part/product/CPUBlock";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<CPUBlock.Summary> = {
  socket: ({ value }) => value?.join(", "),
  plate: ({ value }) => value,
};

const Classes: Partial<Record<keyof CPUBlock.Summary, string>> = {
  socket: "",
  plate: "",
};

export default GenericSummaryCells(
  Components,
  CPUBlock.AttributeLabels,
  CPUBlock.Summary.keyof().options,
  Classes
);
