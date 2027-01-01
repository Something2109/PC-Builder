import { ForbiddenException, NotFoundException, ArgumentMetadata } from "@nestjs/common";
import { ROUTE_ARGS_METADATA } from "@nestjs/common/constants";
import { Session, Tokens } from "@pc-builder/shared/API";
import { ArticleDto, ArticleDtoSchema, ArticleStatus } from "@pc-builder/shared/article";
import { Roles } from "@pc-builder/shared/user";
import { UserService } from "src/user/user.service";
import { validationPipe } from "src/utils/validation.pipe";

import { ArticleController } from "./article.controller";
import { ArticleService } from "./services/article.service";

const session = (role: Roles, type = Tokens.ACCESS) =>
  ({ type, sub: { username: "user", role } }) as unknown as Session;

describe("ArticleController access to unpublished articles", () => {
  const articleService = {
    list: jest.fn().mockResolvedValue([]),
    tags: jest.fn().mockResolvedValue([]),
    topics: jest.fn().mockResolvedValue([]),
    getByIdOrSlug: jest.fn().mockResolvedValue({ id: "a" }),
    create: jest.fn(),
  };
  const userService = { getDisplayName: jest.fn().mockResolvedValue("Lan Anh") };
  const controller = new ArticleController(
    articleService as unknown as ArticleService,
    userService as unknown as UserService
  );
  const page = { page: 1, limit: 10 };

  beforeEach(() => jest.clearAllMocks());

  describe("list", () => {
    it("lets anyone list the published articles", async () => {
      await controller.listArticles({ ...page });
      await controller.listArticles({ ...page, status: ArticleStatus.Published });

      expect(articleService.list).toHaveBeenCalledTimes(2);
    });

    it.each([
      ["an anonymous user", undefined],
      ["a normal user", session(Roles.USER)],
      ["a refresh token", session(Roles.ADMIN, Tokens.REFRESH)],
    ])("forbids %s to list the drafts", async (_, userSession) => {
      await expect(
        controller.listArticles({ ...page, status: ArticleStatus.Draft }, userSession)
      ).rejects.toThrow(ForbiddenException);
      expect(articleService.list).not.toHaveBeenCalled();
    });

    it.each([Roles.ADMIN, Roles.GUEST])("lets the %s list the drafts", async (role) => {
      await controller.listArticles({ ...page, status: ArticleStatus.Draft }, session(role));

      expect(articleService.list).toHaveBeenCalledWith({ ...page, status: ArticleStatus.Draft });
    });
  });

  it("signs a new article with the name of who sends it, not with one of the request", async () => {
    const body = { title: "Title", standfirst: "", content: [], author: "Someone else" };
    const dto: ArticleDto = ArticleDtoSchema.parse(body);
    await controller.createArticle(dto, "user-id");

    expect(dto).not.toHaveProperty("author");
    expect(userService.getDisplayName).toHaveBeenCalledWith("user-id");
    expect(articleService.create).toHaveBeenCalledWith(dto, "Lan Anh");
  });

  it.each(["updateArticle", "legacyUpdateArticle"])(
    "gives %s the time of the version which was changed",
    async (method) => {
      const args: Pick<ArgumentMetadata, "schema">[] = Object.values(
        Reflect.getMetadata(ROUTE_ARGS_METADATA, ArticleController, method)
      );
      const schema = args.find((arg) => arg.schema)!.schema;
      const parse = (value: object) => validationPipe.transform(value, { type: "body", schema });
      const body = { title: "Title", standfirst: "", content: [] };
      const updatedAt = "2026-01-01T00:00:00.000Z";

      expect(await parse({ ...body, updatedAt })).toMatchObject({
        updatedAt: new Date(updatedAt),
      });
      expect(await parse(body)).not.toHaveProperty("updatedAt");
    }
  );

  describe("get", () => {
    it("ignores the preview of an anonymous user", async () => {
      await controller.getArticle("slug", "true");

      expect(articleService.getByIdOrSlug).toHaveBeenCalledWith("slug", false);
    });

    it("ignores the preview of a normal user", async () => {
      await controller.getArticle("slug", "true", session(Roles.USER));

      expect(articleService.getByIdOrSlug).toHaveBeenCalledWith("slug", false);
    });

    it("lets an editor preview a draft", async () => {
      await controller.getArticle("slug", "true", session(Roles.ADMIN));

      expect(articleService.getByIdOrSlug).toHaveBeenCalledWith("slug", true);
    });

    it("returns 404 for a hidden draft", async () => {
      articleService.getByIdOrSlug.mockResolvedValueOnce(null);

      await expect(controller.getArticle("slug", "true")).rejects.toThrow(NotFoundException);
    });
  });

  describe("tags and topics", () => {
    it("declares tags and topics routes before :idOrSlug", () => {
      const methods = Object.getOwnPropertyNames(ArticleController.prototype);
      expect(methods.indexOf("listTags")).toBeLessThan(methods.indexOf("getArticle"));
      expect(methods.indexOf("listTopics")).toBeLessThan(methods.indexOf("getArticle"));
    });

    it.each([
      ["an anonymous user", undefined],
      ["a normal user", session(Roles.USER)],
      ["a refresh token", session(Roles.ADMIN, Tokens.REFRESH)],
    ])("counts published articles only for %s", async (_, userSession) => {
      await controller.listTags("  ddr5 ", userSession);
      await controller.listTopics(userSession);

      expect(articleService.tags).toHaveBeenCalledWith("ddr5", false);
      expect(articleService.topics).toHaveBeenCalledWith(false);
    });

    it.each([Roles.ADMIN, Roles.GUEST])("counts drafts too for %s", async (role) => {
      await controller.listTags(["a", "b"], session(role));
      await controller.listTopics(session(role));

      expect(articleService.tags).toHaveBeenCalledWith(undefined, true);
      expect(articleService.topics).toHaveBeenCalledWith(true);
    });

    it("ignores blank q and caps long q at 200 characters", async () => {
      await controller.listTags("   ");
      await controller.listTags("😀".repeat(250));

      expect(articleService.tags).toHaveBeenNthCalledWith(1, undefined, false);
      expect(articleService.tags).toHaveBeenNthCalledWith(2, "😀".repeat(200), false);
    });
  });
});
