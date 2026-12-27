import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { SequelizeModule } from "@nestjs/sequelize";
import { RetailModule } from "src/retail/retail.module";

import CrawlProcessLog from "@/models/crawler/CrawlProcessLog.entity";
import RawPartModel from "@/models/crawler/RawPart.entity";
import PartInformation from "@/models/parts/PartInformation.entity";

import { CrawlerController } from "./crawler.controller";
import { CrawlerService } from "./crawler.service";

@Module({
  imports: [
    RetailModule,
    SequelizeModule.forFeature([PartInformation, CrawlProcessLog, RawPartModel]),
    ConfigModule,
  ],
  controllers: [CrawlerController],
  providers: [CrawlerService],
})
export class CrawlerModule {}
