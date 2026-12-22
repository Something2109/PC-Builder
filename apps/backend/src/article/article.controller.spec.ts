import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { Session, Tokens } from "@pc-builder/shared/API";
import { ArticleStatus } from "@pc-builder/shared/article";
import { Roles } from "@pc-builder/shared/user";

import { ArticleController } from "./article.controller";
import { ArticleService } from "./services/article.service";
import { ImageService } from "./services/image.service";

const session = (role: Roles, type = Tokens.ACCESS) =>
  ({ type, sub: { username: "user", role } }) as unknown as Session;

describe("ArticleController access to unpublished articles", () => {
  const articleService = {
    list: jest.fn().mockResolvedValue([]),
    getByIdOrSlug: jest.fn().mockResolvedValue({ id: "a" }),
  };
  const controller = new ArticleController(
    articleService as unknown as ArticleService,
    {} as ImageService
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
});
