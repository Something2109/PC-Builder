import { Controller, Get, INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Session, Tokens } from "@pc-builder/shared/API";
import { Roles } from "@pc-builder/shared/user";
import { NextFunction, Request, Response } from "express";
import request from "supertest";

import { AuthSession, AuthUser, ROLE_METADATA_KEY, Role } from "./role.decorator";

const activeSession: Session = {
  type: Tokens.ACCESS,
  sub: { id: "user-1", username: "adminuser", role: Roles.ADMIN },
};

@Role(Roles.USER)
@Controller("test-role")
class TestRoleController {
  @Role(Roles.ADMIN, Roles.GUEST)
  @Get("roles")
  roles() {
    return { ok: true };
  }

  @Get("user")
  user(@AuthUser() user: unknown) {
    return { user: user ?? null };
  }

  @Get("user-id")
  userId(@AuthUser("id") id: unknown) {
    return { id: id ?? null };
  }

  @Get("session")
  session(@AuthSession() session: unknown) {
    return { session: session ?? null };
  }
}

describe("role decorators", () => {
  it("stores roles under ROLE_METADATA_KEY on controllers and handlers", () => {
    expect(ROLE_METADATA_KEY).toBe("roles");
    expect(Reflect.getMetadata(ROLE_METADATA_KEY, TestRoleController)).toEqual([Roles.USER]);
    expect(Reflect.getMetadata(ROLE_METADATA_KEY, TestRoleController.prototype.roles)).toEqual([
      Roles.ADMIN,
      Roles.GUEST,
    ]);
  });

  describe("AuthUser and AuthSession", () => {
    let app: INestApplication;
    let currentSession: Session | undefined;

    beforeAll(async () => {
      const module = await Test.createTestingModule({
        controllers: [TestRoleController],
      }).compile();

      app = module.createNestApplication({ logger: false });
      app.use((req: Request & { session?: Session }, _res: Response, next: NextFunction) => {
        req.session = currentSession;
        next();
      });
      await app.init();
    });

    afterAll(() => app.close());

    beforeEach(() => {
      currentSession = undefined;
    });

    it("returns the full user, a single key, and the session when authenticated", async () => {
      currentSession = activeSession;

      await request(app.getHttpServer()).get("/test-role/user").expect(200, {
        user: activeSession.sub,
      });
      await request(app.getHttpServer()).get("/test-role/user-id").expect(200, {
        id: "user-1",
      });
      await request(app.getHttpServer()).get("/test-role/session").expect(200, {
        session: activeSession,
      });
    });

    it("returns undefined when the request has no session", async () => {
      await request(app.getHttpServer()).get("/test-role/user").expect(200, { user: null });
      await request(app.getHttpServer()).get("/test-role/user-id").expect(200, { id: null });
      await request(app.getHttpServer()).get("/test-role/session").expect(200, { session: null });
    });
  });
});
