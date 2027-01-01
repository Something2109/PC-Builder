import { QueryInterface } from "sequelize";
import { RunnableMigration } from "umzug";

import * as Baseline from "./0001-baseline";
import * as UserSession from "./0002-user-session";
import * as SavedBuild from "./0003-saved-build";
import * as RetailMatch from "./0004-retail-match";
import * as CaseGraphicCardLength from "./0005-case-graphic-card-length";
import * as RetailPrice from "./0006-retail-price";
import * as SampleBuild from "./0007-sample-build";
import * as Accessory from "./0008-accessory";
import * as CpuCoreCount from "./0009-cpu-core-count";
import * as PartCascade from "./0010-part-cascade";
import * as HddCapacity from "./0011-hdd-capacity";
import * as CrawlProcessLog from "./0012-crawl-process-log";
import * as RawPart from "./0013-raw-part";
import * as Article from "./0014-article";
import * as ArticleTag from "./0015-article-tag";
import * as PartVariantGroup from "./0016-part-variant-group";
import * as UniqueKeys from "./0017-unique-keys";

/**
 * Every migration, in order.
 * Add a new file `NNNN-description.ts` exporting `up` and `down`, then list it here.
 * A released migration must never be edited: write a new one instead.
 */
const Migrations: RunnableMigration<QueryInterface>[] = [
  { name: "0001-baseline", up: Baseline.up, down: Baseline.down },
  { name: "0002-user-session", up: UserSession.up, down: UserSession.down },
  { name: "0003-saved-build", up: SavedBuild.up, down: SavedBuild.down },
  { name: "0004-retail-match", up: RetailMatch.up, down: RetailMatch.down },
  {
    name: "0005-case-graphic-card-length",
    up: CaseGraphicCardLength.up,
    down: CaseGraphicCardLength.down,
  },
  { name: "0006-retail-price", up: RetailPrice.up, down: RetailPrice.down },
  { name: "0007-sample-build", up: SampleBuild.up, down: SampleBuild.down },
  { name: "0008-accessory", up: Accessory.up, down: Accessory.down },
  { name: "0009-cpu-core-count", up: CpuCoreCount.up, down: CpuCoreCount.down },
  { name: "0010-part-cascade", up: PartCascade.up, down: PartCascade.down },
  { name: "0011-hdd-capacity", up: HddCapacity.up, down: HddCapacity.down },
  { name: "0012-crawl-process-log", up: CrawlProcessLog.up, down: CrawlProcessLog.down },
  { name: "0013-raw-part", up: RawPart.up, down: RawPart.down },
  { name: "0014-article", up: Article.up, down: Article.down },
  { name: "0015-article-tag", up: ArticleTag.up, down: ArticleTag.down },
  { name: "0016-part-variant-group", up: PartVariantGroup.up, down: PartVariantGroup.down },
  { name: "0017-unique-keys", up: UniqueKeys.up, down: UniqueKeys.down },
];

export default Migrations;
