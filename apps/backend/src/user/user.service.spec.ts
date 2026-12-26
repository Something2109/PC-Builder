import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { Transaction } from "sequelize";
import { Sequelize } from "sequelize-typescript";

import UserModel from "@/models/user/User.entity";

import { UserService } from "./user.service";

describe("UserService.changePassword", () => {
  const service = new UserService({} as Sequelize);
  const transaction = {} as Transaction;
  const user = { password: "", save: jest.fn() };
  const change = (currentPassword: string, newPassword: string) =>
    service.changePassword("u1", { currentPassword, newPassword }, transaction);

  let hash: string;
  let findByPk: jest.Mock;

  beforeEach(async () => {
    hash = await bcrypt.hash("current password", 4);
    user.password = hash;
    user.save.mockReset();
    findByPk = jest.fn().mockResolvedValue(user);
    jest.spyOn(UserModel, "scope").mockReturnValue({ findByPk } as unknown as typeof UserModel);
  });

  afterEach(() => jest.restoreAllMocks());

  it("saves the new password, which the model hashes", async () => {
    // What the BeforeSave hook of the model does.
    user.save.mockImplementation(async () => {
      const instance = { password: user.password, changed: () => true };
      await UserModel.hashPassword(instance as unknown as UserModel);
      user.password = instance.password;
    });

    await change("current password", "another password");

    expect(findByPk).toHaveBeenCalledWith("u1", { transaction });
    expect(user.save).toHaveBeenCalledWith({ transaction });
    expect(await bcrypt.compare("another password", user.password)).toBe(true);
  });

  it("refuses a wrong current password, not as an expired session", async () => {
    const error = await change("wrong password", "another password").catch((err) => err);

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.getResponse()).toEqual({ currentPassword: "The current password is wrong." });
    expect(user.save).not.toHaveBeenCalled();
    expect(user.password).toBe(hash);
  });

  it("refuses the same password again", async () => {
    const error = await change("current password", "current password").catch((err) => err);

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.getResponse()).toEqual({ newPassword: expect.stringMatching(/different/) });
    expect(user.save).not.toHaveBeenCalled();
  });

  it("refuses a deleted user", async () => {
    findByPk.mockResolvedValue(null);

    await expect(change("current password", "another password")).rejects.toThrow(
      UnauthorizedException
    );
  });
});
