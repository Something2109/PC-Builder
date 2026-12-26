import { ConflictException, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test, TestingModule } from "@nestjs/testing";
import { Tokens } from "@pc-builder/shared/API";
import { Sequelize } from "sequelize-typescript";
import { UserService } from "src/user/user.service";

import { AuthService } from "./auth.service";
import { Rotation, SessionService } from "./session.service";

describe("AuthService", () => {
  let service: AuthService;
  let userService: any;
  let jwtService: any;
  let sessionService: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UserService,
          useValue: {
            create: jest.fn(),
            verify: jest.fn(),
            getIdentity: jest.fn(),
            changePassword: jest.fn(),
          },
        },
        {
          provide: SessionService,
          useValue: {
            open: jest.fn(),
            rotate: jest.fn(),
            close: jest.fn(),
            isOpen: jest.fn(),
            closeOthers: jest.fn(),
          },
        },
        {
          provide: Sequelize,
          useValue: { transaction: (run: (transaction: string) => unknown) => run("transaction") },
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn(),
            verifyAsync: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    userService = module.get<UserService>(UserService);
    jwtService = module.get<JwtService>(JwtService);
    sessionService = module.get<SessionService>(SessionService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("signUp", () => {
    it("should successfully sign up a user", async () => {
      const username = "newuser";
      const password = "password123";
      const mockUser = { id: "u1", username, role: "user" };
      const mockTokens = { access_token: "access", refresh_token: "refresh" };

      userService.create.mockResolvedValue(mockUser);
      userService.verify.mockResolvedValue(mockUser);
      jwtService.signAsync
        .mockResolvedValueOnce(mockTokens.access_token)
        .mockResolvedValueOnce(mockTokens.refresh_token);

      const result = await service.signUp(username, password);

      expect(userService.create).toHaveBeenCalledWith({ username, password });
      expect(userService.verify).toHaveBeenCalledWith({ username, password });
      expect(sessionService.open).toHaveBeenCalledWith(
        expect.any(String),
        "u1",
        mockTokens.refresh_token,
        expect.any(Date)
      );
      expect(result).toEqual({ user: mockUser, tokens: mockTokens });
    });

    it("should throw ConflictException if username is already in use", async () => {
      const username = "existinguser";
      const password = "password123";

      userService.create.mockResolvedValue(null);

      await expect(service.signUp(username, password)).rejects.toThrow(ConflictException);
      expect(userService.create).toHaveBeenCalledWith({ username, password });
      expect(userService.verify).not.toHaveBeenCalled();
    });
  });

  describe("logIn", () => {
    it("should successfully log in a user", async () => {
      const username = "user1";
      const password = "password123";
      const mockUser = { id: "u1", username, role: "user" };
      const mockTokens = { access_token: "access", refresh_token: "refresh" };

      userService.verify.mockResolvedValue(mockUser);
      jwtService.signAsync
        .mockResolvedValueOnce(mockTokens.access_token)
        .mockResolvedValueOnce(mockTokens.refresh_token);

      const result = await service.logIn(username, password);

      expect(userService.verify).toHaveBeenCalledWith({ username, password });
      expect(sessionService.open).toHaveBeenCalledWith(
        expect.any(String),
        "u1",
        mockTokens.refresh_token,
        expect.any(Date)
      );
      expect(result).toEqual({ user: mockUser, tokens: mockTokens });
    });
  });

  describe("refresh", () => {
    const stored = { id: "u1", username: "user1", role: "user" };
    const payload = { sub: { ...stored, role: "admin" }, type: Tokens.REFRESH, sid: "s1" };

    beforeEach(() => {
      jwtService.verifyAsync.mockResolvedValue(payload);
      userService.getIdentity.mockResolvedValue(stored);
      jwtService.signAsync.mockResolvedValueOnce("new_access").mockResolvedValueOnce("new_refresh");
    });

    it("replaces the tokens, with the current role of the user", async () => {
      sessionService.rotate.mockResolvedValue(Rotation.ROTATED);

      const result = await service.refresh("Bearer old");

      expect(jwtService.verifyAsync).toHaveBeenCalledWith("old");
      expect(sessionService.rotate).toHaveBeenCalledWith(
        "s1",
        "old",
        "new_refresh",
        expect.any(Date)
      );
      expect(jwtService.signAsync.mock.calls[0][0].sub).toEqual(stored);
      expect(result).toEqual({
        user: stored,
        tokens: { access_token: "new_access", refresh_token: "new_refresh" },
      });
    });

    it("only gives an access token to a concurrent request", async () => {
      sessionService.rotate.mockResolvedValue(Rotation.CONCURRENT);

      const { tokens } = await service.refresh("Bearer old");

      expect(tokens).toEqual({ access_token: "new_access" });
    });

    it("refuses the token of a closed session", async () => {
      sessionService.rotate.mockResolvedValue(Rotation.REFUSED);

      await expect(service.refresh("Bearer old")).rejects.toThrow(UnauthorizedException);
    });

    it("refuses the token of a deleted user", async () => {
      userService.getIdentity.mockResolvedValue(null);

      await expect(service.refresh("Bearer old")).rejects.toThrow(UnauthorizedException);
      expect(sessionService.rotate).not.toHaveBeenCalled();
    });

    it.each([
      ["an access token", { ...payload, type: Tokens.ACCESS }],
      ["a token without a session", { ...payload, sid: undefined }],
    ])("refuses %s", async (_, other) => {
      jwtService.verifyAsync.mockResolvedValue(other);

      await expect(service.refresh("Bearer old")).rejects.toThrow(UnauthorizedException);
    });

    it("tells an expired token from an invalid one", async () => {
      jwtService.verifyAsync.mockRejectedValue(
        Object.assign(new Error("expired"), { name: "TokenExpiredError" })
      );
      await expect(service.refresh("Bearer old")).rejects.toThrow("Refresh Token Expired");

      jwtService.verifyAsync.mockRejectedValue(new Error("Signature validation failed"));
      await expect(service.refresh("Bearer old")).rejects.toThrow("Invalid Refresh Token");
    });

    it("does not report a database failure as an invalid token", async () => {
      sessionService.rotate.mockRejectedValue(new Error("connection lost"));

      await expect(service.refresh("Bearer old")).rejects.toThrow("connection lost");
    });
  });

  describe("changePassword", () => {
    const options = { currentPassword: "current password", newPassword: "another password" };
    const change = () => service.changePassword("u1", "Bearer token", options);
    const tokenOf = (id: string) => ({ type: Tokens.REFRESH, sid: "s1", sub: { id } });

    beforeEach(() => {
      jwtService.verifyAsync.mockResolvedValue(tokenOf("u1"));
      sessionService.isOpen.mockResolvedValue(true);
    });

    it("closes the other sessions with the change, and keeps the current one", async () => {
      await change();

      expect(sessionService.isOpen).toHaveBeenCalledWith("s1", "u1");
      expect(userService.changePassword).toHaveBeenCalledWith("u1", options, "transaction");
      expect(sessionService.closeOthers).toHaveBeenCalledWith("s1", "u1", "transaction");
      expect(sessionService.close).not.toHaveBeenCalled();
    });

    it("keeps every session when the password is refused", async () => {
      userService.changePassword.mockRejectedValue(new Error("wrong"));

      await expect(change()).rejects.toThrow("wrong");
      expect(sessionService.closeOthers).not.toHaveBeenCalled();
    });

    it.each([
      ["a closed session", () => sessionService.isOpen.mockResolvedValue(false)],
      [
        "the session of another user",
        () => jwtService.verifyAsync.mockResolvedValue(tokenOf("u2")),
      ],
      ["an invalid refresh token", () => jwtService.verifyAsync.mockRejectedValue(new Error())],
    ])("refuses %s", async (_, prepare) => {
      prepare();

      await expect(change()).rejects.toThrow(UnauthorizedException);
      expect(userService.changePassword).not.toHaveBeenCalled();
    });
  });

  describe("logOut", () => {
    it("closes the session of the token only", async () => {
      jwtService.verifyAsync.mockResolvedValue({ type: Tokens.REFRESH, sid: "s1", sub: {} });

      await service.logOut("Bearer token");

      expect(sessionService.close).toHaveBeenCalledWith("s1");
    });

    it("ignores an invalid token", async () => {
      jwtService.verifyAsync.mockRejectedValue(new Error("invalid"));

      await expect(service.logOut("Bearer token")).resolves.toBeUndefined();
      expect(sessionService.close).not.toHaveBeenCalled();
    });
  });
});
