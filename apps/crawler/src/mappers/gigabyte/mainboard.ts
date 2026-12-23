import { Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";

const Mainboard: MapperSource = {
  file: "parts/gigabyte/mainboard.json",
  product: Products.MAIN,
  map: () => null,
};

export default Mainboard;
