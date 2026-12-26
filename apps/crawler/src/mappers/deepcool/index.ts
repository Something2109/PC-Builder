import { BrandMapper } from "../core/types";
import AIO from "./aio";
import Case from "./case";
import Cooler from "./cooler";
import Fan from "./fan";
import PSU from "./psu";

const Mapper: BrandMapper = {
  brand: "Deepcool",
  sources: [Case, PSU, Cooler, AIO, Fan],
};

export default Mapper;
