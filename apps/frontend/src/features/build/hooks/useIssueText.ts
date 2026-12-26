import {
  BuildIssue,
  CategoryLabels,
  IssueCategory,
  IssueMessages,
  formatIssue,
} from "@pc-builder/shared/build/issue";
import { Information, Infos, Product, Products } from "@pc-builder/shared/part";
import { useMemo } from "react";

import { useI18n } from "@/i18n/client";
import { createLabels, Labels } from "@/i18n/labels";
import { fill } from "@/i18n/translate";

/** What an issue of any code can carry. */
type Params = Partial<{ product: Products; info: Infos; attribute: string }>;

/** The parameters to write in the text: the products and the specifications by their name. */
function namedParams(params: Params, label: Labels) {
  const { product, info, attribute } = params;
  const attributes: Record<string, string> = (info && Information.Labels[info]) ?? {};

  return {
    ...Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)])),
    ...(product && { product: label.inline(Product.Label[product] ?? product) }),
    ...(info && {
      attribute: label.inline(
        attribute ? (attributes[attribute] ?? attribute) : (Information.Label[info] ?? info)
      ),
    }),
  };
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The messages of the compatibility checks. */
export function useIssueText() {
  const { locale, messages } = useI18n();

  return useMemo(() => {
    const label = createLabels(messages.labels, locale);

    return {
      issueText({ code, params, message }: Pick<BuildIssue, "code" | "params" | "message">) {
        const text = messages.issue[code];
        if (text) return capitalize(fill(text, locale, namedParams(params as Params, label)));

        // A code newer than this page only has the message of the backend.
        return code in IssueMessages ? formatIssue(code, params as never) : message;
      },
      categoryText: (category: IssueCategory) =>
        messages.issue[category] ?? CategoryLabels[category] ?? category,
    };
  }, [messages, locale]);
}
