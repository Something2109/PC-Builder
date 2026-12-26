import { Module } from "@nestjs/common";
import { SequelizeModule } from "@nestjs/sequelize";

import PartInformation from "@/models/parts/PartInformation.entity";
import RetailProduct from "@/models/sellers/SellerProduct.entity";

import { RetailController } from "./retail.controller";
import { RetailService } from "./retail.service";

@Module({
  imports: [SequelizeModule.forFeature([RetailProduct, PartInformation])],
  controllers: [RetailController],
  providers: [RetailService],
  exports: [RetailService],
})
export class RetailModule {}
