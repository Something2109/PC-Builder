import { MapContext, PartDraft } from "../core/types";
import { megabytes } from "../core/values";

/**
 * The level of a cache written without one (`6 MB`, `8 MB Intel Smart Cache`), by code name.
 * L2: the last level of the FSB era and of the Atom cores. The source writes "L2 Cache" for other
 * products of the same code name or with the same cores (Bay Trail for Avoton, Rangeley,
 * Moorefield and Merrifield; Cedarview for Centerton; Apollo Lake for Denverton; Snow Ridge for
 * Parker Ridge), or the same amount as "Total L2 Cache" (Grand Ridge).
 */
const L2_CODE_NAMES =
  /^(?:Tualatin|Presler|Penryn|Wolfdale|Lincroft|Penwell|Cloverview|Cedarview|Centerton|Bay Trail|Braswell|Cherry Trail|Avoton|Rangeley|Moorefield|Merrifield|SoFIA (?:3G R|LTE)|Apollo Lake|Denverton|Gemini Lake(?: Refresh)?|Elkhart Lake|Snow Ridge|Parker Ridge|Grand Ridge)$/i;

/** L3: the processors since Nehalem and the Itaniums. */
const L3_CODE_NAMES =
  /^(?:Nehalem|Westmere|Bloomfield|Lynnfield|Clarksfield|Clarkdale|Arrandale|Gulftown|Jasper Forest|Sandy Bridge|Ivy Bridge|Gladden|Haswell|Crystal Well|Devil's Canyon|Broadwell|Hewitt Lake|Skylake|Kaby Lake|Amber Lake|Coffee Lake|Whiskey Lake|Comet Lake|Cascade Lake|Cooper Lake|Ice Lake|Tiger Lake|Rocket Lake|Jasper Lake|Lakefield|Alder Lake|Twin Lake|Raptor Lake|Amston Lake|Meteor Lake|Arrow Lake|Lunar Lake|Panther Lake|Wildcat Lake|Bartlett Lake|Sapphire Rapids|Emerald Rapids|Granite Rapids|Sierra Forest|Clearwater Forest|Poulson|Kittson)\b/i;

/** The last level of all of these is L3, and the pages of the newest ones have no code name yet. */
const L3_MODELS = /\bCore Ultra\b|\bXeon 6\d{3}P\b/i;

/**
 * Processors whose "L2 Cache" is their last level: other records of the code name (Skylake,
 * Dunnington) or of the same cores (Montvale for Montecito) call the same amount L3.
 */
const MISLABELLED_L2 = /^(?:Skylake|Dunnington|Montecito)$/;

export function cache(
  text: string | undefined,
  totalL2: string | undefined,
  codeName: string | undefined,
  model: string | undefined,
  context: MapContext
): PartDraft["processor_cache"] {
  const L2_cache = megabytes(totalL2)[0];
  if (!text) return { L2_cache };

  // A few Ice Lake and Kaby Lake cells are bare KB: 10240, 15360
  const size = megabytes(/^\d{4,}$/.test(text) ? `${text} KB` : text)[0];
  const name = codeName ?? "";
  const written = text.match(/L[23]/)?.[0];
  const northwood = name === "Northwood" && (size ?? 0) > 1;

  if (written === "L2" && (MISLABELLED_L2.test(name) || northwood)) {
    context.issue("processor_cache.L2_cache", "other records of these cores say L3", text);
    return { L2_cache };
  }
  if (written === "L2" || (!written && L2_CODE_NAMES.test(name))) return { L2_cache: size };
  const isNew = !codeName && L3_MODELS.test(model?.replace(/[®™]/g, "") ?? "");
  if (written === "L3" || L3_CODE_NAMES.test(name) || isNew) return { L2_cache, L3_cache: size };

  context.issue("processor_cache", "cache of unknown level", text);
  return { L2_cache };
}
