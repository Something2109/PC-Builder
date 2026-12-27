import { Products } from "@pc-builder/shared/part";
import {
  AllowNull,
  AutoIncrement,
  Column,
  DataType,
  Index,
  Model,
  PrimaryKey,
  Table,
} from "sequelize-typescript";

import { Tables } from "../interface";

/**
 * A part as the website of its brand describes it, before any mapping. It stays until the page is
 * crawled again, so that a corrected mapper does not need another crawl.
 */
@Table({ tableName: Tables.RAW_PART, modelName: Tables.RAW_PART })
export default class RawPartModel extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT)
  declare id: number;

  @AllowNull(false)
  @Column(DataType.STRING(64))
  declare scraper: string;

  @AllowNull(false)
  @Column(DataType.STRING(32))
  declare product: Products;

  /** Not unique: some pages describe several versions of a product. Null when it is not known. */
  @Column(DataType.TEXT)
  declare url: string | null;

  /**
   * Of the scraper, the product, the page and the record: the same record of a page is kept once.
   * An index of these columns would accept the same record again when the page is null.
   */
  @Index({ unique: true })
  @AllowNull(false)
  @Column(DataType.CHAR(64))
  declare hash: string;

  /** JSON as text, not a JSON column: MySQL would change the order of its names. */
  @AllowNull(false)
  @Column(DataType.TEXT("long"))
  declare record: string;

  /** The last crawl which found it. */
  @AllowNull(false)
  @Column(DataType.STRING)
  declare sessionId: string;
}
