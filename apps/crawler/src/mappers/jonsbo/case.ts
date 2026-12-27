import { Infos, Products } from "@pc-builder/shared/part";

import { MapContext, MapperSource, PartDraft } from "../core/types";
import { mainboardFormFactors, number } from "../core/values";
import { frontPorts } from "./case-ports";
import { drives, fans, psuSupports, radiators, splitRadiators } from "./case-supports";
import { ignoreCommon, links, modelName, names, read, sides } from "./helpers";

type Spec = NonNullable<PartDraft[Infos.CASE_SPEC]>;

/** The short side of an ATX mainboard, which lies along the depth. */
const ATX_DEPTH = 244;

/**
 * The sides by their letters or by `(depth/width/height)`, never by their order. The size with the
 * feet is on the line `(overall size)`, which comes last.
 */
function caseSize(text: string | undefined, boards: string, context: MapContext): Spec {
  if (!text) return {};
  const lines = text.split("\n").filter((line) => sides(line).length > 0);
  const line = lines.find((one) => /overall size/i.test(one)) ?? lines[0];
  const order = /\((\w+)\/(\w+)\/(\w+)\)/.exec(text)?.slice(1);
  const letters: Record<string, string> = { depth: "D", width: "W", height: "H" };
  const values = Object.fromEntries(
    sides(line).map(({ value, letter }, i) => [letter ?? letters[order?.[i] ?? ""], value])
  );

  const [width, height, length] = [values.W, values.H, values.D ?? values.L];
  if (!width || !height || !length) {
    context.issue("case_spec", "sides in an unknown order", text);
    return {};
  }
  if (length < ATX_DEPTH && mainboardFormFactors(boards).includes("ATX")) {
    context.issue("case_spec", "the depth is too small for the mainboards", text);
    return { height };
  }
  return { width, height, length };
}

/** The lengths of `Up to435mm`, `330-400mm` and `325mm-350mm`. */
const millimeters = (text: string) =>
  [...text.matchAll(/(\d+(?:\.\d+)?)(?=\s*(?:mm|-\s*\d+(?:\.\d+)?\s*mm))/gi)].map(([value]) =>
    Number(value)
  );

/** The longest part, with an issue when it depends on the others. */
function clearance(name: string, text: string | undefined, context: MapContext) {
  if (!text) return undefined;
  const found = millimeters(text);
  if (found.length === 0) {
    context.issue(`case_spec.${name}`, "no length", text);
    return undefined;
  }
  if (new Set(found).size > 1) {
    context.issue(`case_spec.${name}`, "depends on the other parts", text);
  }
  return Math.max(...found);
}

/** Each line is a mode of the case. The lower of the heights for Intel and AMD fits both. */
function coolerHeight(text: string | undefined, context: MapContext) {
  const heights = text
    ?.split("\n")
    .map((line) => {
      const values = millimeters(line);
      return /Intel.*AMD/i.test(line) ? Math.min(...values) : Math.max(...values);
    })
    .filter(Number.isFinite);
  if (!heights?.length) return undefined;
  if (new Set(millimeters(text!)).size > 1) {
    context.issue("case_spec.max_cooler_height", "depends on the other parts", text);
  }
  return Math.max(...heights);
}

const Case: MapperSource = {
  file: "parts/jonsbo/case.json",
  product: Products.CASE,
  map: (record, context) => {
    ignoreCommon(record);
    record.ignore(
      /^(?:(?:Case )?Material|Glass|Side Plate|Internal Structure|Fan Speed Control|Governor|Lighting Accessories)$/i,
      /^(?:Version|N\.W\.|G\.W\.)$/,
      // The finish of each version
      /^X400(?: PRO)?$/,
      /(?:材质|配件)$/
    );

    const boards = read(record, /^Mother ?board/i) ?? "";
    for (const name of boards.match(/CEB|XL-ATX/g) ?? []) {
      context.issue(Infos.CASE_MAIN, "no matching form factor", name);
    }

    // The key can also have the type: `ATX PS2 PSU Clearance`, `SFX PSU Support`
    const psu = record
      .match(/^(?:ATX PS2 |SFX )?PSU |^Power supply/i)
      .map(({ key }) => ({ key, text: read(record, new RegExp(`^${key}$`))! }));
    const psuText = psu
      .map(({ text }) =>
        text.replace(/recommended length(?: is)? ≤\d+mm|GPU length is ≤\d+mm/gi, "")
      )
      .filter((text) => millimeters(text).length > 0)
      .join("\n");

    const cooling = splitRadiators(
      read(record, /^(?:Fan|Fan mounting position|Cooling Syster?m)$/i)
    );
    const liquid = read(
      record,
      /^(?:Radiator (?:support|Clearance)|Water Cooling|AIO Support|Liquid Cooler)$/i
    );

    // `320mm Display Card / 157mm CPU Cooler`
    const both = read(record, /^Supply$/);
    const inBoth = (name: string) =>
      both?.split("/").find((part) => part.toLowerCase().includes(name));

    // The size without the feet comes first when the page has both
    const bodySize = read(record, /^Dimensions?\s*\(w\/o/i);
    const firstSize = read(record, /^Dimensions?(?:\s*\(with .*)?$/i);
    // The first one is of the screen, when the case has one
    const size = read(record, /^Dimension \(2\)$/) ?? firstSize ?? bodySize;

    return {
      ...names(modelName(record.text("Model"))),
      ...links(record),
      [Infos.CASE_SPEC]: {
        ...caseSize(size, boards.replace(/XL-ATX/g, ""), context),
        expansion_slot: number(read(record, /^(?:PCI )?Expansion S(?:lo|ol)ts?$/i)),
        max_cooler_height: coolerHeight(
          read(record, /CPU (?:Air )?Cooler/i) ?? inBoth("cpu cooler"),
          context
        ),
        max_graphic_card_length: clearance(
          "max_graphic_card_length",
          read(record, /^(?:Max\. ?)?Disp(?:lay|aly) Card|^Video Card|^Graphics card|^GPU /i) ??
            inBoth("display card"),
          context
        ),
        max_psu_length: clearance("max_psu_length", psuText || undefined, context),
      },
      [Infos.CASE_MAIN]: mainboardFormFactors(boards.replace(/XL-ATX|CEB/g, "")).map(
        (form_factor) => ({ form_factor })
      ),
      [Infos.CASE_RADIATOR]: [...cooling.radiatorRows, ...radiators(liquid, context)],
      [Infos.CASE_FAN]: fans(cooling.fanText, context),
      [Infos.CASE_HARD_DRIVE]: drives(read(record, /^Drive Bays?$/i), context),
      [Infos.CASE_PSU]: psuSupports(psu.map(({ key, text }) => `${key} ${text}`).join(" ")),
      [Infos.EXTERNAL_PORTS]: frontPorts(read(record, /^(?:Front )?I\/?O(?: Ports?)?$/i), context),
    };
  },
};

export default Case;
