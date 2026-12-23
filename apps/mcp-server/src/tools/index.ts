import { articleTools } from "./articles";
import { buildTools } from "./build";
import { catalogTools } from "./catalog";
import { Registrar } from "./define";
import { partTools } from "./parts";

export const allTools: Registrar[] = [
  ...partTools,
  ...catalogTools,
  ...buildTools,
  ...articleTools,
];
