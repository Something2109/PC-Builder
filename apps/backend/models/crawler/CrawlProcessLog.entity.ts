import type { CrawlProcessLog as Log } from "@pc-builder/shared/crawler";

import { Products } from "@pc-builder/shared/part";
import {
  AllowNull,
  AutoIncrement,
  Column,
  DataType,
  Default,
  Index,
  Model,
  PrimaryKey,
  Table,
} from "sequelize-typescript";

import { Tables } from "../interface";

/** What happened to one page of a crawl. Kept for 14 days. */
@Table({
  tableName: Tables.CRAWL_PROCESS_LOG,
  modelName: Tables.CRAWL_PROCESS_LOG,
  updatedAt: false,
})
export default class CrawlProcessLog extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT)
  declare id: number;

  // With the date: MySQL cannot sort the rows in memory when they keep whole pages
  @Index("crawl_process_log_session_id_created_at")
  @AllowNull(false)
  @Column(DataType.STRING)
  declare sessionId: string;

  @Index("crawl_process_log_scraper_name_created_at")
  @AllowNull(false)
  @Column(DataType.STRING)
  declare scraperName: string;

  @AllowNull(false)
  @Column(DataType.STRING(32))
  declare product: Products;

  @AllowNull(false)
  @Column(DataType.TEXT)
  declare url: string;

  @AllowNull(false)
  @Column(DataType.STRING(16))
  declare status: Log["status"];

  @AllowNull(false)
  @Column(DataType.JSON)
  declare fetchStage: Log["fetchStage"];

  @AllowNull(false)
  @Column(DataType.JSON)
  declare extractStage: Log["extractStage"];

  @AllowNull(false)
  @Column(DataType.JSON)
  declare parseStage: Log["parseStage"];

  @Column(DataType.JSON)
  declare errorDetails: Log["errorDetails"] | null;

  @Index("crawl_process_log_session_id_created_at")
  @Index("crawl_process_log_scraper_name_created_at")
  @Index("crawl_process_log_created_at")
  @AllowNull(false)
  @Default(DataType.NOW)
  @Column(DataType.DATE)
  declare createdAt: Date;
}
