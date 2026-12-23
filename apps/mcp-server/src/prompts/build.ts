import type { GetPromptResult } from "@modelcontextprotocol/sdk/types.js";

import { z } from "zod";

import { PRODUCTS_URI } from "../resources/catalog";
import { Registrar } from "../tools/define";

function userMessage(text: string): GetPromptResult {
  return { messages: [{ role: "user", content: { type: "text", text } }] };
}

const optionalLine = (label: string, value?: string) => (value ? `\n${label}: ${value}` : "");

export const planBuildPrompt: Registrar = (server) => {
  server.registerPrompt(
    "plan_build",
    {
      title: "Plan a PC build",
      description: "Choose a compatible set of parts for a use case, step by step.",
      argsSchema: {
        use_case: z.string().describe("What the PC is for, such as 1440p gaming or video editing"),
        budget: z.string().optional().describe("Budget, if there is one"),
        preferences: z
          .string()
          .optional()
          .describe("Anything else, such as preferred brands, size or noise"),
      },
    },
    ({ use_case, budget, preferences }) =>
      userMessage(
        `Help me plan a PC build.\nUse case: ${use_case}` +
          optionalLine("Budget", budget) +
          optionalLine("Preferences", preferences) +
          `

Work with the PC Builder tools:
1. Read ${PRODUCTS_URI} for the categories and how each fits in a build list.
2. Start with the CPU and the graphic card, which matter most for the use case. Use list_filters
   and list_brands to narrow list_parts, and compare_parts to choose between candidates.
3. Pick each further part with get_suitable_parts so it fits the parts already chosen:
   mainboard, RAM, storage, PSU, case, then cooling.
4. Run validate_build on the finished list and fix every problem it reports.
5. The catalog has no prices, so do not quote any. If there is a budget, say which choices it
   affects and leave the price check to me.

Finish with a table of the chosen parts (category, name, ID) and one line on why each was chosen.`
      )
  );
};

export const reviewBuildPrompt: Registrar = (server) => {
  server.registerPrompt(
    "review_build",
    {
      title: "Review a PC build",
      description: "Check a list of parts for compatibility problems and suggest fixes.",
      argsSchema: {
        parts: z.string().describe("The parts, by name or ID, one per line or comma-separated"),
      },
    },
    ({ parts }) =>
      userMessage(
        `Review this PC build:\n${parts}

1. Find each part with list_parts (search by name) to get its category and ID.
2. Put the IDs in a build list and run validate_build.
3. For each problem, explain it plainly and suggest a replacement found with get_suitable_parts.
4. Mention any category the build is missing, such as a PSU or cooling.`
      )
  );
};

export const allPrompts: Registrar[] = [planBuildPrompt, reviewBuildPrompt];
