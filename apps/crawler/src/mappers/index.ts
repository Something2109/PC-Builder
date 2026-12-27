import AMD from "./amd";
import ASUS from "./asus";
import { BrandMapper } from "./core/types";
import Deepcool from "./deepcool";
import Gigabyte from "./gigabyte";
import GSkill from "./gskill";
import Intel from "./intel";
import Jonsbo from "./jonsbo";
import Kingston from "./kingston";
import Lexar from "./lexar";
import LianLi from "./lianli";
import MSI from "./msi";
import NVIDIA from "./nvidia";
import Thermalright from "./thermalright";

/** The mapping of the crawled data of every brand. */
export const BrandMappers: Record<string, BrandMapper> = {
  amd: AMD,
  asus: ASUS,
  deepcool: Deepcool,
  gigabyte: Gigabyte,
  gskill: GSkill,
  intel: Intel,
  jonsbo: Jonsbo,
  kingston: Kingston,
  lexar: Lexar,
  lianli: LianLi,
  msi: MSI,
  nvidia: NVIDIA,
  thermalright: Thermalright,
};
