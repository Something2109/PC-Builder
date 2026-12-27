import { JSDOM } from "jsdom";

import { Products } from "../../types/Enum";
import { APIWebsiteInfo, RequestObject, RequestOptions } from "../../types/interface";

const domain = "https://www.jonsbo.com";
const listPath = "/en/product/";
/** Static pages, each with the whole list. The website has no API. */
const mapping: { [key in Products]?: { list: string; discontinued: string } } = {
  [Products.CASE]: { list: "ComputerCase", discontinued: "EOLModel/ComputerCaseEOLModel" },
  [Products.COOLER]: {
    list: "AirCoolingRadiator",
    discontinued: "EOLModel/AirCoolingRadiatorEOLModel",
  },
  [Products.AIO]: { list: "AIOLiquidRadiator", discontinued: "EOLModel/AIOLiquidRadiatorEOLModel" },
  [Products.FAN]: { list: "ComputerCaseFan", discontinued: "EOLModel/FANEOLModel" },
};

type ProductPage = { url: string; document: Document };

const listRequest = (product: Products, name: string): RequestOptions => ({
  request: { url: new URL(`${listPath}${name}.html`, domain) },
  product,
});

const collapse = (text?: string | null) => (text ?? "").replace(/[\s\u00a0]+/g, " ").trim();

/** Around a paragraph shown inside a line, which often cuts a number: `800-180` `0RPM`. */
const JOINT = "\0";
const BLOCK = /^(?:P|DIV|BR|TR|TABLE|UL|OL|LI|H\d)$/;

/** The text as the page shows it: a line for each block, the non-breaking spaces kept. */
function shownText(node: Node): string {
  if (node.nodeType === 3) return (node.textContent ?? "").replace(/[ \t\r\n]+/g, " ");
  if (/^(?:STYLE|SCRIPT)$/.test(node.nodeName)) return "";

  const text = [...node.childNodes].map(shownText).join("");
  const isInline = /display:\s*inline/.test((node as Element).getAttribute("style") ?? "");
  if (isInline) return JOINT + text + JOINT;
  return BLOCK.test(node.nodeName) ? `\n${text}\n` : text;
}

/** The columns of a line are only told apart by a run of spaces. */
const toLines = (text: string) =>
  text
    .replace(/ *\0 */g, "")
    .split(/\n|[ \u00a0]{3,}/)
    .map(collapse)
    .filter(Boolean);

const PAIR = /^(\p{L}(?:[^:：;；,，(]|\([^:：)]*\)){0,79}?)\s*[:：]+\s*(.*)$/u;
/** Labels inside a value: `Top: 2 x 120mm`, `AMD: AM4/AM5`. */
const PART_OF_VALUE = /^(?:top|bottom|front|rear|back|side(?: panel)?|left|right|intel|amd)$/i;

/** The `name: value` pairs. A line without a name goes on with the value above. */
function readPairs(list: Element): [string, string][] {
  const lines = toLines(shownText(list));
  const pairs: { name: string; values: string[] }[] = [];

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    // `Dimension <line> (with handle/feet and other protrusions)：382mm * 198mm* 335mm`
    if (!/[:：]/.test(line) && /^\([^)]*\)\s*[:：]/.test(lines[i + 1] ?? "")) {
      line = `${line} ${lines[++i]}`;
    }

    const [, name, value] = line.match(PAIR) ?? [];
    if (name && !PART_OF_VALUE.test(name)) pairs.push({ name, values: value ? [value] : [] });
    else pairs.at(-1)?.values.push(line);
  }

  // The titles of a group of lines have no value
  return pairs
    .filter(({ values }) => values.length > 0)
    .map(({ name, values }) => [name, values.join("\n")]);
}

const CrawlInfo: APIWebsiteInfo<ProductPage, Record<string, string>> = {
  domain,

  delayMs: 1000,

  path(product: Products) {
    const names = mapping[product];
    return names ? listRequest(product, names.list) : null;
  },

  async extract(response, info) {
    const { product } = info;
    const url = new URL((info.request as RequestObject).url);
    const { document } = new JSDOM(await response.text()).window;

    if (url.pathname.startsWith(listPath)) {
      const links = [...document.querySelectorAll('li p > a[href*="/en/products/"]')];
      if (links.length === 0) {
        throw new Error(`There's possibly a change in the list ${url.href}`);
      }

      const next: RequestOptions[] = links.map((link) => {
        const url = new URL(link.getAttribute("href")!, domain);
        return { request: { url }, product, productUrl: url };
      });
      const { list, discontinued } = mapping[product]!;
      if (url.pathname.endsWith(`/${list}.html`)) next.push(listRequest(product, discontinued));
      return { raw: [], next };
    }

    const list = document.querySelector(".tablisttable");
    if (!list || readPairs(list).length === 0 || !document.querySelector(".showtop_r h2")) {
      throw new Error(`There's possibly a change in the specification page ${url.href}`);
    }
    return { raw: [{ url: url.href, document }], next: [] };
  },

  async parse({ url, document }) {
    const result: Record<string, string> = { url };
    const img = document.querySelector("#bigImg")?.getAttribute("src");
    if (img) result["img"] = new URL(img, domain).href;
    result["Model"] = collapse(document.querySelector(".showtop_r h2")?.textContent);

    const counts = new Map<string, number>();
    for (const [title, value] of readPairs(document.querySelector(".tablisttable")!)) {
      const name = title === "Model" ? "Specification Model" : title;
      const count = (counts.get(name) ?? 0) + 1;
      counts.set(name, count);
      // The pages of two models have the same names again for the second one
      result[count > 1 ? `${name} (${count})` : name] = value;
    }

    return result;
  },
};

export default CrawlInfo;
