import type { GetPromptResult } from "@modelcontextprotocol/sdk/types.js";

import { z } from "zod";

import { Registrar } from "../tools/define";

function userMessage(text: string): GetPromptResult {
  return { messages: [{ role: "user", content: { type: "text", text } }] };
}

const optionalLine = (label: string, value?: string) => (value ? `\n${label}: ${value}` : "");

const BUDGET_STEP = `- Split the budget between the categories by use before searching, and show me the split. For
  example, the graphic card takes the largest share for gaming, and the CPU, RAM and storage take
  more for editing or work. Keep something for the PSU, case and cooling. If the budget is not
  clearly an amount in VND, ask me first.
- Search each category in stock within its share: set price_max in list_parts and
  get_suitable_parts, with sort_key "price" and sort_order "desc" to see the most expensive ones
  first. Compare the shops of the candidates with get_part_prices. Move what one category leaves
  to the next ones.
`;

const BUDGET_CHECK = `, with the budget as a full number. If the total is over,
  replace the parts that matter least for the use case, then validate and add up again`;

const PRICE_RULES = `Be honest about prices:
- Only quote prices that the tools gave. Never invent, estimate or convert one, and never recall one
  from memory.
- A price limit hides the parts without a price in stock. If nothing fits, say so. Search again
  without the limit only to name a part whose price I have to check myself.
- Name every part without a price, and say that the real total is higher than the one shown.
- Give the date of the prices, and warn me about the ones that are several days old: they may have
  changed.`;

export const planBuildPrompt: Registrar = (server) => {
  server.registerPrompt(
    "plan_build",
    {
      title: "Plan a PC build",
      description: "Choose a compatible set of parts for a use case, step by step.",
      argsSchema: {
        use_case: z.string().describe("What the PC is for, such as 1440p gaming or video editing"),
        budget: z.string().optional().describe("Budget in VND, if there is one, such as 25000000"),
        preferences: z
          .string()
          .optional()
          .describe("Anything else, such as preferred brands, size or noise"),
      },
    },
    ({ use_case, budget, preferences }) =>
      userMessage(
        `Help me plan a PC build.\nUse case: ${use_case}` +
          optionalLine("Budget in VND", budget) +
          optionalLine("Preferences", preferences) +
          `

Work with the PC Builder tools:
${budget ? BUDGET_STEP : ""}- Start with the parts that matter most for the use case, usually the CPU and the graphic card.
  Use list_filters to narrow list_parts, and get_part_details with several IDs to choose between
  candidates.
- Pick each further part with get_suitable_parts so it fits the parts already chosen:
  mainboard, RAM, storage, PSU, case, then cooling.
- Run validate_build on the finished list and fix every problem it reports.
- Run get_build_price on the finished list${budget ? BUDGET_CHECK : ""}.

${PRICE_RULES}

Finish with a table of the chosen parts (category, name, ID, price, shop with its link, date of the
price), one line on why each was chosen, and the total${budget ? " next to the budget" : ""}.`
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
