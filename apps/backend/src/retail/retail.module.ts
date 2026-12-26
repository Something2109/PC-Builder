import { Module } from "@nestjs/common";
import { SequelizeModule } from "@nestjs/sequelize";

import PartInformation from "@/models/parts/PartInformation.entity";
import RetailPrice from "@/models/sellers/RetailPrice.entity";
import RetailProduct from "@/models/sellers/SellerProduct.entity";

import { RetailController } from "./retail.controller";
import { RetailService } from "./retail.service";

@Module({
  imports: [SequelizeModule.forFeature([RetailProduct, RetailPrice, PartInformation])],
  controllers: [RetailController],
  providers: [RetailService],
  exports: [RetailService],
})
export class RetailModule {}
