import { PRICE_DAYS, PUBLIC_STATUSES } from "@pc-builder/shared/retailer/Product";

import { Tables } from "../interface";

/**
 * The SQL condition of a price which counts: of a sure product, in stock and read lately.
 * RetailService.offers does the same in code, as it also shows the others.
 * @param table The name of the products of the shops in the query.
 */
export const isLive = (table: string = Tables.RETAIL_PRODUCT) =>
  [
    `\`${table}\`.\`availability\` = 1`,
    `\`${table}\`.\`price\` > 0`,
    `\`${table}\`.\`updated_at\` > UTC_TIMESTAMP() - INTERVAL ${PRICE_DAYS} DAY`,
    `\`${table}\`.\`status\` IN (${PUBLIC_STATUSES.map((status) => `'${status}'`).join(", ")})`,
  ].join(" AND ");
