import { articleTools } from "./articles";
import { buildTools } from "./build";
import { Registrar } from "./define";
import { partTools } from "./parts";
import { priceTools } from "./prices";

export const allTools: Registrar[] = [...partTools, ...buildTools, ...priceTools, ...articleTools];
