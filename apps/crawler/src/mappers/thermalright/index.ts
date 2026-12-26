import { BrandMapper } from "../core/types";
import AIO from "./aio";
import Case from "./case";
import Cooler from "./cooler";
import Fan from "./fan";
import PSU from "./psu";

const Mapper: BrandMapper = {
  brand: "Thermalright",
  sources: [Cooler, AIO, Fan, PSU, Case],
};

export default Mapper;
