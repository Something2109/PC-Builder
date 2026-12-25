import { BrandMapper } from "../core/types";
import Case from "./case";
import Cooler from "./cooler";
import GraphicCard from "./graphic-card";
import Mainboard from "./mainboard";
import PSU from "./psu";
import RAM from "./ram";
import SSD from "./ssd";

const Mapper: BrandMapper = {
  brand: "Gigabyte",
  sources: [Mainboard, GraphicCard, Case, SSD, PSU, Cooler, RAM],
};

export default Mapper;
