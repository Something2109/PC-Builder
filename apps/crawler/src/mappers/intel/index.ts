import { BrandMapper } from "../core/types";
import CPU from "./cpu";
import GPU from "./gpu";

/** `parts/arkintel/desktop-error.json` only repeats records of `cpu.json`. */
const Mapper: BrandMapper = {
  brand: "Intel",
  sources: [CPU, GPU],
};

export default Mapper;
