import { INestApplication, Logger } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { Session, Tokens } from "@pc-builder/shared/API";
import { Roles } from "@pc-builder/shared/user";
import cookieParser from "cookie-parser";
import { NextFunction, Request, Response } from "express";
import { validationPipe } from "src/utils/validation.pipe";
import request from "supertest";

import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";

const user = { id: "user-1", username: "testuser1", role: Roles.USER };
const activeSession: Session = { type: Tokens.ACCESS, sub: user };

function getSetCookies(res: request.Response): string[] {
  const header = res.headers["set-cookie"];
  if (Array.isArray(header)) return header;
  return header ? [header] : [];
}

describe("AuthController", () => {
  let app: INestApplication;
  let currentSession: Session | undefined;
  const authService = {
    signUp: jest.fn(),
    logIn: jest.fn(),
    refresh: jest.fn(),
    logOut: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: APP_PIPE, useValue: validationPipe },
      ],
    }).compile();

    app = module.createNestApplication({ logger: false });
    app.use(cookieParser());
    app.use((req: Request & { session?: Session }, _res: Response, next: NextFunction) => {
      req.session = currentSession;
      next();
    });
    await app.init();
  });

  afterAll(() => app.close());
  beforeEach(() => {
    jest.clearAllMocks();
    currentSession = undefined;
    jest.spyOn(Logger.prototype, "debug").mockImplementation();
  });
  afterEach(() => jest.restoreAllMocks());

  it("signs up a new user, sets Bearer auth cookies, and blocks signed-in users", async () => {
    authService.signUp.mockResolvedValue({
      user,
      tokens: { access_token: "acc-1", refresh_token: "ref-1" },
    });

    const res = await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ username: "testuser1", password: "password123" })
      .expect(201, user);

    expect(authService.signUp).toHaveBeenCalledWith("testuser1", "password123");
    const cookies = getSetCookies(res);
    expect(cookies.find((c) => c.startsWith(`${Tokens.ACCESS}=Bearer%20acc-1;`))).toEqual(
      expect.stringContaining("HttpOnly")
    );
    expect(cookies.find((c) => c.startsWith(`${Tokens.REFRESH}=Bearer%20ref-1;`))).toEqual(
      expect.stringContaining("Secure")
    );

    await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ username: "has space", password: "password123" })
      .expect(400);

    currentSession = activeSession;
    await request(app.getHttpServer())
      .post("/auth/signup")
      .send({ username: "testuser2", password: "password123" })
      .expect(403);
    expect(authService.signUp).toHaveBeenCalledTimes(1);
  });

  it("logs in a user with status 200, sets cookies, and blocks signed-in users", async () => {
    authService.logIn.mockResolvedValue({
      user,
      tokens: { access_token: "acc-2", refresh_token: "ref-2" },
    });

    const res = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ username: "testuser1", password: "password123" })
      .expect(200, user);

    expect(authService.logIn).toHaveBeenCalledWith("testuser1", "password123");
    const cookies = getSetCookies(res);
    expect(cookies.some((c) => c.startsWith(`${Tokens.ACCESS}=Bearer%20acc-2;`))).toBe(true);
    expect(cookies.some((c) => c.startsWith(`${Tokens.REFRESH}=Bearer%20ref-2;`))).toBe(true);

    currentSession = activeSession;
    await request(app.getHttpServer())
      .post("/auth/login")
      .send({ username: "testuser1", password: "password123" })
      .expect(403);
    expect(authService.logIn).toHaveBeenCalledTimes(1);
  });

  it("handles GET /auth/me for missing cookie, invalid session, and valid session", async () => {
    await request(app.getHttpServer()).get("/auth/me").expect(200, { user: null });

    await request(app.getHttpServer())
      .get("/auth/me")
      .set("Cookie", [`${Tokens.ACCESS}=Bearer expired`])
      .expect(401);

    currentSession = activeSession;
    await request(app.getHttpServer())
      .get("/auth/me")
      .set("Cookie", [`${Tokens.ACCESS}=Bearer valid`])
      .expect(200, { user });
  });

  it("refreshes tokens and only rotates the refresh cookie when a new one is returned", async () => {
    await request(app.getHttpServer()).post("/auth/refresh").expect(401);
    expect(authService.refresh).not.toHaveBeenCalled();

    authService.refresh.mockResolvedValueOnce({
      user,
      tokens: { access_token: "acc-3" },
    });
    const noRotate = await request(app.getHttpServer())
      .post("/auth/refresh")
      .set("Cookie", [`${Tokens.REFRESH}=Bearer old-ref`])
      .expect(200, user);

    expect(authService.refresh).toHaveBeenCalledWith("Bearer old-ref");
    const noRotateCookies = getSetCookies(noRotate);
    expect(noRotateCookies).toHaveLength(1);
    expect(noRotateCookies[0]).toContain(`${Tokens.ACCESS}=Bearer%20acc-3;`);

    authService.refresh.mockResolvedValueOnce({
      user,
      tokens: { access_token: "acc-4", refresh_token: "new-ref" },
    });
    const rotated = await request(app.getHttpServer())
      .post("/auth/refresh")
      .set("Cookie", [`${Tokens.REFRESH}=Bearer old-ref`])
      .expect(200, user);

    const rotatedCookies = getSetCookies(rotated);
    expect(rotatedCookies.some((c) => c.startsWith(`${Tokens.ACCESS}=Bearer%20acc-4;`))).toBe(true);
    expect(rotatedCookies.some((c) => c.startsWith(`${Tokens.REFRESH}=Bearer%20new-ref;`))).toBe(
      true
    );
  });

  it("logs out with or without a refresh cookie and clears both cookies", async () => {
    const withCookie = await request(app.getHttpServer())
      .post("/auth/logout")
      .set("Cookie", [`${Tokens.REFRESH}=Bearer ref-9`])
      .expect(200, {});

    expect(authService.logOut).toHaveBeenCalledWith("Bearer ref-9");
    const cleared1 = getSetCookies(withCookie);
    expect(cleared1.some((c) => c.startsWith(`${Tokens.ACCESS}=;`))).toBe(true);
    expect(cleared1.some((c) => c.startsWith(`${Tokens.REFRESH}=;`))).toBe(true);

    jest.clearAllMocks();
    const withoutCookie = await request(app.getHttpServer()).post("/auth/logout").expect(200, {});
    expect(authService.logOut).not.toHaveBeenCalled();
    const cleared2 = getSetCookies(withoutCookie);
    expect(cleared2.some((c) => c.startsWith(`${Tokens.ACCESS}=;`))).toBe(true);
    expect(cleared2.some((c) => c.startsWith(`${Tokens.REFRESH}=;`))).toBe(true);
  });
});
