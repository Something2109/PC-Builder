import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { MongooseModule } from "@nestjs/mongoose";
import { SequelizeModule } from "@nestjs/sequelize";
import { RetailModule } from "src/retail/retail.module";

import CrawlProcessLog from "@/models/crawler/CrawlProcessLog.entity";
import PartInformation from "@/models/parts/PartInformation.entity";

import { CrawlerController } from "./crawler.controller";
import { CrawlerService } from "./crawler.service";
import { RawPartClass, RawPartSchema } from "./entities/RawPart.entity";

@Module({
  imports: [
    RetailModule,
    MongooseModule.forFeature([{ name: RawPartClass.name, schema: RawPartSchema }]),
    SequelizeModule.forFeature([PartInformation, CrawlProcessLog]),
    ConfigModule,
  ],
  controllers: [CrawlerController],
  providers: [CrawlerService],
})
export class CrawlerModule {}
