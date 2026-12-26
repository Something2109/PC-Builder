import { Infos, Products } from "@pc-builder/shared/part";

import { MapperSource } from "../core/types";
import { number } from "../core/values";
import { variants } from "./common";
import { fanSpec } from "./fan-spec";

const Fan: MapperSource = {
  file: "parts/lianli/fan.json",
  product: Products.FAN,
  map(record, context) {
    const spec = fanSpec(record, context);
    // The tables which compare the fans, or list their modes
    if (!spec) {
      record.ignore(/./);
      return null;
    }
    record.ignore(/CONTROLLER$/i, "INCLUDED ACCESSORIES", "CABLE", /LEDS?\b/i);
    record.ignore(/^(?:LOCKED CURRENT|START-UP VOLTAGE|I?INPUT (?:CURRENT|POWER))$/i);
    record.ignore(/^OPERAT(?:E|ING|ION|IONAL) VOLTAGE$/i);

    const count = number(record.text("NUMBER OF FANS", "FAN QUANTITY"));
    const name = record.text("PRODUCT NAME", "MODEL NAME") ?? "";
    const isReverse = /reverse/i.test(record.text("BLADE TYPE") ?? "") && !/reverse/i.test(name);
    const box = count && count > 1 && !/pack/i.test(name) ? `(${count} Pack)` : "";
    return variants(
      record,
      { [Infos.FAN_SPEC]: { ...spec, count } },
      {
        suffix: [isReverse && "Reverse Blade", box].filter(Boolean).join(" "),
        // The columns of the 120 and the 140 mm fans are mixed on some pages
        rename(name, code) {
          // `TL120` and `TL 120` are on the same pages
          const title = name.replace(/\b([A-Z]{2})(1[24]0)\b/g, "$1 $2");
          const size = { "12": "120", "14": "140" }[code.match(/^1[24](?=R?[A-Z])/)?.[0] ?? ""];
          if (!size || !/1[24]0/.test(title) || title.includes(size)) return title;
          context.issue("name", `another size than the model ${code}`, title);
          return title.replace(/1[24]0/, size);
        },
      }
    );
  },
};

export default Fan;
