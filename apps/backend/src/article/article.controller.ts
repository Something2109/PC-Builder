import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import * as API from "@pc-builder/shared/API";
import {
  ArticleDto,
  ArticleDtoSchema,
  ArticleStatus,
  ArticleUpdate,
  ArticleUpdateSchema,
} from "@pc-builder/shared/article";
import { EditorRoles } from "@pc-builder/shared/user";
import { UserService } from "src/user/user.service";
import { AuthSession, AuthUser, Role } from "src/utils/role/role.decorator";
import { ZodValidationPipe } from "src/utils/utils.modules";

import { QueryFilterPipe, ArticleFilter } from "./article.pipe";
import { ArticleService } from "./services/article.service";

const CreateValidator = new ZodValidationPipe(ArticleDtoSchema);
const UpdateValidator = new ZodValidationPipe(ArticleUpdateSchema);
const QueryValidator = new QueryFilterPipe();

/** How many related articles are given. */
const RELATED_LIMIT = 4;

function isEditor(session?: API.Session) {
  return session?.type === API.Tokens.ACCESS && EditorRoles.includes(session.sub.role);
}

@Controller("article")
export class ArticleController {
  constructor(
    private articleService: ArticleService,
    private userService: UserService
  ) {}

  @Get()
  async listArticles(
    @Query(QueryValidator) criteria: ArticleFilter & API.PageOptions,
    @AuthSession() session?: API.Session
  ) {
    if (criteria.status && criteria.status !== ArticleStatus.Published && !isEditor(session)) {
      throw new ForbiddenException("You are not authorized to list unpublished articles!");
    }

    return this.articleService.list(criteria);
  }

  @Get(":idOrSlug")
  async getArticle(
    @Param("idOrSlug") idOrSlug: string,
    @Query("preview") preview?: string,
    @AuthSession() session?: API.Session
  ) {
    // Only the editors can preview a draft: for the others, the draft does not exist.
    const isPreview = preview === "true" && isEditor(session);
    const result = await this.articleService.getByIdOrSlug(idOrSlug, isPreview);

    if (!result) {
      throw new NotFoundException(`Cannot find article: ${idOrSlug}`);
    }
    return result;
  }

  @Get(":idOrSlug/related")
  async listRelated(@Param("idOrSlug") idOrSlug: string) {
    return this.articleService.related(idOrSlug, RELATED_LIMIT);
  }

  @Role(...EditorRoles)
  @Post()
  async createArticle(@Body(CreateValidator) dto: ArticleDto, @AuthUser("id") userId: string) {
    return this.articleService.create(dto, await this.userService.getDisplayName(userId));
  }

  // RESTful PUT endpoint
  @Role(...EditorRoles)
  @Put(":id")
  async updateArticle(@Param("id") id: string, @Body(UpdateValidator) dto: ArticleUpdate) {
    const result = await this.articleService.update(id, dto);

    if (!result) {
      throw new NotFoundException(`Cannot find article of id: ${id}`);
    }
    return result;
  }

  // Legacy POST endpoint for backward compatibility with frontend forms
  @Role(...EditorRoles)
  @Post(":id")
  async legacyUpdateArticle(@Param("id") id: string, @Body(UpdateValidator) dto: ArticleUpdate) {
    const result = await this.articleService.update(id, dto);

    if (!result) {
      throw new NotFoundException(`Cannot find article of id: ${id}`);
    }
    return result;
  }

  @Role(...EditorRoles)
  @Delete(":id")
  async deleteArticle(@Param("id") id: string) {
    const result = await this.articleService.delete(id);

    if (!result) {
      throw new NotFoundException(`Cannot find article of id: ${id}`);
    }
    return result;
  }

  @Role(...EditorRoles)
  @Post(":id/publish")
  async publishArticle(@Param("id") id: string) {
    const result = await this.articleService.publish(id);

    if (!result) {
      throw new NotFoundException(`Cannot find article of id: ${id}`);
    }
    return result;
  }
}
