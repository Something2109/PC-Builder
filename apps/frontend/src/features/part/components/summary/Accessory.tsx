import * as Accessory from "@pc-builder/shared/part/product/Accessory";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<Accessory.Summary> = {
  type: ({ value }) => value,
  interface: ({ value }) => value,
};

const Classes: Partial<Record<keyof Accessory.Summary, string>> = {
  type: "",
  interface: "",
};

export default GenericSummaryCells(
  Components,
  Accessory.AttributeLabels,
  Accessory.Summary.keyof().options,
  Classes
);
