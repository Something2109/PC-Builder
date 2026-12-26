import { Body, Controller, Get, HttpCode, Param, Post, Query } from "@nestjs/common";
import {
  RetailDecision,
  RetailDecisionSchema,
  RetailHistoryQuery,
  RetailHistoryQuerySchema,
  RetailImport,
  RetailImportSchema,
  RetailOffersQuery,
  RetailOffersQuerySchema,
  RetailQuery,
  RetailQuerySchema,
} from "@pc-builder/shared/retailer/Product";
import { ShopPartsQuery, ShopPartsQuerySchema } from "@pc-builder/shared/retailer/shops";
import { Roles } from "@pc-builder/shared/user";
import { Role } from "src/utils/role/role.decorator";
import { ZodValidationPipe } from "src/utils/utils.modules";

import { RetailService } from "./retail.service";

/** The products of the shops: their review, and the prices for everyone. */
@Controller("retail")
export class RetailController {
  constructor(private readonly service: RetailService) {}

  @Get("offers")
  async offers(
    @Query(new ZodValidationPipe(RetailOffersQuerySchema)) { parts }: RetailOffersQuery
  ) {
    return this.service.offers(parts);
  }

  @Get("history")
  async history(
    @Query(new ZodValidationPipe(RetailHistoryQuerySchema)) { part }: RetailHistoryQuery
  ) {
    return this.service.history(part);
  }

  @Get("shops")
  async shops() {
    return this.service.shops();
  }

  @Get("shops/:shop")
  async shopParts(
    @Param("shop") shop: string,
    @Query(new ZodValidationPipe(ShopPartsQuerySchema)) { part }: ShopPartsQuery,
    @Query() params: Record<string, string | string[]>
  ) {
    return this.service.shopParts(shop, params, part);
  }

  @Role(Roles.ADMIN)
  @Get()
  async list(
    @Query(new ZodValidationPipe(RetailQuerySchema)) query: RetailQuery,
    @Query() params: Record<string, string | string[]>
  ) {
    return this.service.list(query, params);
  }

  @Role(Roles.ADMIN)
  @Post("decision")
  @HttpCode(204)
  async decide(@Body(new ZodValidationPipe(RetailDecisionSchema)) body: RetailDecision) {
    await this.service.decide(body);
  }

  @Role(Roles.ADMIN)
  @Post("import")
  @HttpCode(200)
  async import(@Body(new ZodValidationPipe(RetailImportSchema)) { items }: RetailImport) {
    return this.service.import(items);
  }

  @Role(Roles.ADMIN)
  @Post("rematch")
  @HttpCode(200)
  async rematch() {
    return this.service.rematch();
  }
}
