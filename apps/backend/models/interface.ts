import { Op, WhereOptions } from "sequelize";
import { Model } from "sequelize-typescript";

enum Tables {
  USER = "user",
  USER_SESSION = "user_session",
  SAVED_BUILD = "saved_build",
  PART = "part_information",
  RETAIL_PRODUCT = "retail_product",
  RETAIL_PRICE = "retail_price",
  ALIAS_ENTRY = "alias_entry",
  ALIAS_LEARNER_LOG = "alias_learner_log",
  CRAWL_PROCESS_LOG = "crawl_process_log",
  RAW_PART = "raw_part",
  ARTICLE = "article",
}

enum ModelScopes {
  SUMMARY = "summary",
  FILTER = "filter",
  DETAIL = "detail",
}

const PartDefaultScope = {
  attributes: {
    exclude: ["createdAt", "updatedAt"],
  },
};

/**
 * A processor sold for several sockets has them in one value, as `LGA775, PGA478`,
 * and is found by each of them.
 */
const socketFilter = (sockets: string[]) => ({
  [Op.or]: [
    { [Op.in]: sockets },
    ...sockets
      .flatMap((socket) => [`${socket}, %`, `%, ${socket}`, `%, ${socket}, %`])
      .map((pattern) => ({ [Op.like]: pattern })),
  ],
});

function defaultFilter<T extends Model<Attributes, any>, Attributes extends {}>(options?: {
  [key in keyof Attributes]?: string[] | number[];
}) {
  if (!options) return {};

  const where = Object.entries(options).reduce((acc, [key, entries]) => {
    const data = entries as string[] | number[] | undefined;

    if (!data || data.length === 0) return acc;

    let targetKey = key;
    if (key === "brand") targetKey = "brandId";
    if (key === "series") targetKey = "seriesId";

    if (typeof data[0] === "number" && targetKey !== "brandId" && targetKey !== "seriesId") {
      acc[targetKey] = { [Op.between]: data };
    } else if (key === "socket") {
      acc[targetKey] = socketFilter(data as string[]);
    } else {
      acc[targetKey] = entries;
    }
    return acc;
  }, {} as any);

  return where as WhereOptions<T>;
}

export { Tables, ModelScopes, defaultFilter, PartDefaultScope };
