import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import {
  BulkLearnDto,
  BulkLearnSchema,
  CreateAliasDto,
  CreateAliasSchema,
  UpdateAliasDto,
  UpdateAliasSchema,
} from "@pc-builder/shared/part";
import { Roles } from "@pc-builder/shared/user";
import { Role } from "src/utils/role/role.decorator";

import { AliasService } from "./alias.service";

@Controller("alias")
export class AliasController {
  constructor(private readonly service: AliasService) {}

  @Get()
  async listAliases(@Query() params: Record<string, string | string[]>) {
    return this.service.list(params);
  }

  @Get(":id")
  async getAlias(@Param("id", ParseIntPipe) id: number) {
    return this.service.get(id);
  }

  @Role(Roles.ADMIN)
  @Post()
  async createAlias(@Body({ schema: CreateAliasSchema }) body: CreateAliasDto) {
    return this.service.create(body);
  }

  @Role(Roles.ADMIN)
  @Put(":id")
  async updateAlias(
    @Param("id", ParseIntPipe) id: number,
    @Body({ schema: UpdateAliasSchema }) body: UpdateAliasDto
  ) {
    return this.service.update(id, body);
  }

  @Role(Roles.ADMIN)
  @Delete(":id")
  async deleteAlias(@Param("id", ParseIntPipe) id: number) {
    await this.service.delete(id);
    return { success: true };
  }

  @Role(Roles.ADMIN)
  @Get("learner/logs")
  async listLogs(@Query() params: Record<string, string | string[]>) {
    return this.service.listLogs(params);
  }

  @Role(Roles.ADMIN)
  @Post("learner/logs/:id/approve")
  async approveLog(@Param("id", ParseIntPipe) id: number) {
    return { success: true, log: await this.service.approveLog(id) };
  }

  @Role(Roles.ADMIN)
  @Post("learner/logs/:id/reject")
  async rejectLog(@Param("id", ParseIntPipe) id: number) {
    return { success: true, log: await this.service.rejectLog(id) };
  }

  @Role(Roles.ADMIN)
  @Post("learner/learn")
  async bulkLearn(@Body({ schema: BulkLearnSchema }) body: BulkLearnDto) {
    return { success: true, newlyLearned: await this.service.learn(body) };
  }
}
