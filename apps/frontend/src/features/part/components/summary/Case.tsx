import * as Case from "@pc-builder/shared/part/product/Case";

import { GenericSummaryCells, InfoSummaryMapping } from "../utils/Summary";

const Components: InfoSummaryMapping<Case.Summary> = {
  form_factor: ({ value }) => value,
  mainboard_support: ({ value }) => value?.join(", "),
  radiator_support: ({ value }) => value?.join(", "),
  psu_support: ({ value }) => value?.join(", "),
};

const Classes: Partial<Record<keyof Case.Summary, string>> = {
  form_factor: "",
  mainboard_support: "",
  radiator_support: "",
  psu_support: "",
};

export default GenericSummaryCells(
  Components,
  Case.AttributeLabels,
  Case.Summary.keyof().options,
  Classes
);
