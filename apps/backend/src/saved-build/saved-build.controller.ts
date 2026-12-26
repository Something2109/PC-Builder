import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from "@nestjs/common";
import {
  CreateSavedBuildDto,
  CreateSavedBuildSchema,
  PublishSampleDto,
  PublishSampleSchema,
  UpdateSavedBuildDto,
  UpdateSavedBuildSchema,
} from "@pc-builder/shared/build/saved";
import { Roles } from "@pc-builder/shared/user";
import { AuthUser, Role } from "src/utils/role/role.decorator";
import { ZodValidationPipe } from "src/utils/utils.modules";

import { SavedBuildService } from "./saved-build.service";

const IdPipe = new ParseUUIDPipe({
  exceptionFactory: () => new NotFoundException("The build is not found."),
});
const SignedIn = () => Role(...Object.values(Roles));

@Controller("saved-build")
export class SavedBuildController {
  constructor(private readonly service: SavedBuildService) {}

  /** Public: the builds the admins show to everybody. */
  @Get("samples")
  async listSamples() {
    return this.service.listSamples();
  }

  /** Public: the link is the permission. */
  @Get("shared/:shareId")
  async getShared(@Param("shareId") shareId: string) {
    return this.service.getShared(shareId);
  }

  @SignedIn()
  @Get()
  async list(@AuthUser("id") userId: string) {
    return this.service.list(userId);
  }

  @SignedIn()
  @Get(":id")
  async get(@AuthUser("id") userId: string, @Param("id", IdPipe) id: string) {
    return this.service.get(userId, id);
  }

  @SignedIn()
  @Post()
  async create(
    @AuthUser("id") userId: string,
    @Body(new ZodValidationPipe(CreateSavedBuildSchema)) body: CreateSavedBuildDto
  ) {
    return this.service.create(userId, body);
  }

  @SignedIn()
  @Put(":id")
  async update(
    @AuthUser("id") userId: string,
    @Param("id", IdPipe) id: string,
    @Body(new ZodValidationPipe(UpdateSavedBuildSchema)) body: UpdateSavedBuildDto
  ) {
    return this.service.update(userId, id, body);
  }

  @SignedIn()
  @Delete(":id")
  async delete(@AuthUser("id") userId: string, @Param("id", IdPipe) id: string) {
    await this.service.delete(userId, id);
    return { success: true };
  }

  @SignedIn()
  @Post(":id/share")
  async share(@AuthUser("id") userId: string, @Param("id", IdPipe) id: string) {
    return this.service.share(userId, id);
  }

  @Role(Roles.ADMIN)
  @Post(":id/sample")
  async publish(
    @AuthUser("id") userId: string,
    @Param("id", IdPipe) id: string,
    @Body(new ZodValidationPipe(PublishSampleSchema)) { use }: PublishSampleDto
  ) {
    return this.service.publish(userId, id, use);
  }

  @Role(Roles.ADMIN)
  @Delete(":id/sample")
  async unpublish(@AuthUser("id") userId: string, @Param("id", IdPipe) id: string) {
    return this.service.unpublish(userId, id);
  }

  @SignedIn()
  @Delete(":id/share")
  async unshare(@AuthUser("id") userId: string, @Param("id", IdPipe) id: string) {
    return this.service.unshare(userId, id);
  }
}
