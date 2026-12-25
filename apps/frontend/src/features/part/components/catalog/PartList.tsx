import { Products } from "@pc-builder/shared/part";

import { getAvailableProducts } from "@/utils/catalog";

import { CategoryNav } from "./CategoryNav";

const title: { [key in Products]: string } = {
  [Products.CPU]: "CPU",
  [Products.GPU]: "GPU",
  [Products.GRAPHIC_CARD]: "Graphic Card",
  [Products.MAIN]: "Mainboard",
  [Products.RAM]: "RAM",
  [Products.SSD]: "SSD",
  [Products.HDD]: "HDD",
  [Products.PSU]: "PSU",
  [Products.CASE]: "Case",
  [Products.COOLER]: "Cooler",
  [Products.AIO]: "AIO",
  [Products.FAN]: "Fan",
  [Products.CPU_BLOCK]: "CPU Block",
  [Products.PUMP]: "Pump",
  [Products.RADIATOR]: "Radiator",
};

export default async function PartList({ path }: { path: string }) {
  const products = await getAvailableProducts();

  return (
    <CategoryNav path={path} categories={products.map((part) => ({ part, title: title[part] }))} />
  );
}
