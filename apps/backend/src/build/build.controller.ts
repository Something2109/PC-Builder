import {
  Controller,
  Param,
  Post,
  Body,
  Query,
  NotFoundException,
  ParseEnumPipe,
} from "@nestjs/common";
import { BuildService } from "./build.service";
import Build from "@pc-builder/shared/build";
import { Products } from "@pc-builder/shared/part";

const ProductValidator = new ParseEnumPipe(Products, {
  exceptionFactory: () => new NotFoundException("Product's not found"),
});

@Controller("build")
export class BuildController {
  constructor(private readonly service: BuildService) {}

  @Post()
  async getSummary(@Body({ schema: Build.Schema.nullish() }) buildList: Build.List) {
    return await this.service.getPartDetails(buildList);
  }

  @Post("validate")
  async validate(@Body({ schema: Build.Schema.nullish() }) buildList: Build.List) {
    return await this.service.validate(buildList);
  }

  @Post(":product")
  async getSuitablePart(
    @Param("product", ProductValidator) part: Products,
    @Body({ schema: Build.Schema.nullish() }) buildList: Build.List = {},
    @Query() params: Record<string, string | string[]>
  ) {
    return await this.service.getSuitablePart(part, buildList, params);
  }
}
