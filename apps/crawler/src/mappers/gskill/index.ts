import { BrandMapper } from "../core/types";
import AIO from "./aio";
import Case from "./case";
import PSU from "./psu";
import RAM from "./ram";
import SSD from "./ssd";

const Mapper: BrandMapper = {
  brand: "G.Skill",
  sources: [RAM, SSD, PSU, AIO, Case],
};

export default Mapper;
