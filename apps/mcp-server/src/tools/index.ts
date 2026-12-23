import { buildTools } from "./build";
import { ToolRegistrar } from "./define";
import { partTools } from "./parts";

export const allTools: ToolRegistrar[] = [...partTools, ...buildTools];
