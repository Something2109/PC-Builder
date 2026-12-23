import AMD from "./amd";
import ASUS from "./asus";
import { BrandMapper } from "./core/types";
import Gigabyte from "./gigabyte";
import GSkill from "./gskill";
import Intel from "./intel";
import Kingston from "./kingston";
import Lexar from "./lexar";
import MSI from "./msi";
import NVIDIA from "./nvidia";

/** The mapping of the crawled data of every brand. */
export const BrandMappers: Record<string, BrandMapper> = {
  amd: AMD,
  asus: ASUS,
  gigabyte: Gigabyte,
  gskill: GSkill,
  intel: Intel,
  kingston: Kingston,
  lexar: Lexar,
  msi: MSI,
  nvidia: NVIDIA,
};
