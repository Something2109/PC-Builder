import { articleTools } from "./articles";
import { buildTools } from "./build";
import { Registrar } from "./define";
import { partTools } from "./parts";

export const allTools: Registrar[] = [...partTools, ...buildTools, ...articleTools];
