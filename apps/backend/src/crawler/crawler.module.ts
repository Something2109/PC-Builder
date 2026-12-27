import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { MongooseModule } from "@nestjs/mongoose";
import { SequelizeModule } from "@nestjs/sequelize";
import { RetailModule } from "src/retail/retail.module";

import PartInformation from "@/models/parts/PartInformation.entity";

import { CrawlerController } from "./crawler.controller";
import { CrawlerService } from "./crawler.service";
import { CrawlProcessLogClass, CrawlProcessLogSchema } from "./entities/CrawlProcessLog.entity";

@Module({
  imports: [
    RetailModule,
    MongooseModule.forFeature([{ name: CrawlProcessLogClass.name, schema: CrawlProcessLogSchema }]),
    SequelizeModule.forFeature([PartInformation]),
    ConfigModule,
  ],
  controllers: [CrawlerController],
  providers: [CrawlerService],
})
export class CrawlerModule {}
