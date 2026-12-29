import { PRICE_DAYS, PUBLIC_STATUSES } from "@pc-builder/shared/retailer/Product";

import { Tables } from "../interface";
import { isLive } from "./live";

describe("isLive", () => {
  it("builds the live-price SQL condition for the retail product table by default", () => {
    const statuses = PUBLIC_STATUSES.map((status) => `'${status}'`).join(", ");

    expect(isLive()).toBe(
      [
        `\`${Tables.RETAIL_PRODUCT}\`.\`availability\` = 1`,
        `\`${Tables.RETAIL_PRODUCT}\`.\`price\` > 0`,
        `\`${Tables.RETAIL_PRODUCT}\`.\`updated_at\` > UTC_TIMESTAMP() - INTERVAL ${PRICE_DAYS} DAY`,
        `\`${Tables.RETAIL_PRODUCT}\`.\`status\` IN (${statuses})`,
      ].join(" AND ")
    );
  });

  it("uses a custom table or alias name on every column condition", () => {
    const sql = isLive("rp");

    expect(sql.split(" AND ")).toEqual([
      "`rp`.`availability` = 1",
      "`rp`.`price` > 0",
      `\`rp\`.\`updated_at\` > UTC_TIMESTAMP() - INTERVAL ${PRICE_DAYS} DAY`,
      "`rp`.`status` IN ('matched', 'approved')",
    ]);
  });
});
