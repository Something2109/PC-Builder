import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import * as API from "@pc-builder/shared/API";
import * as User from "@pc-builder/shared/user";
import * as bcrypt from "bcrypt";
import { Transaction } from "sequelize";
import { Sequelize } from "sequelize-typescript";

import UserModel, { UserModelScope } from "@/models/user/User.entity";

@Injectable()
export class UserService {
  constructor(private readonly sequelize: Sequelize) {}

  async verify({ username, password }: { username: string; password: string }) {
    const user = await UserModel.scope(UserModelScope.VERIFY).findOne({
      where: { username },
    });

    if (!user)
      throw new NotFoundException({
        username: `No username match ${username}`,
      });

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid)
      throw new UnauthorizedException({
        password: "Password not match",
      });

    const { password: _, ...info } = user.toJSON();

    return info as User.JwtPayload;
  }

  async create({ username, password }: User.LogInOptions): Promise<User.Detail | null> {
    const [user, created] = await UserModel.findOrBuild({
      where: { username },
      defaults: { password },
    });

    if (!created) return null;

    await this.sequelize.transaction(async (transaction) => await user.save({ transaction }));

    const { password: _, ...result } = user.toJSON();

    return result;
  }

  async list({
    page,
    limit,
    sort_key,
    sort_order,
    ...options
  }: User.FilterOptions & API.PageOptions): Promise<User.Information[] | null> {
    const validSortFields = ["id", "username", "name", "role"];
    const order: [string, string][] | undefined =
      sort_key && validSortFields.includes(sort_key)
        ? [[sort_key, sort_order || "asc"]]
        : undefined;

    const userList = await UserModel.scope(UserModelScope.SUMMARY).findAll({
      where: options,
      offset: (page - 1) * limit,
      limit,
      order,
    });

    return userList.map((val) => val.toJSON());
  }

  async get(username: string): Promise<User.Detail | null> {
    const user = await UserModel.scope(UserModelScope.DETAIL).findOne({
      where: { username },
    });

    if (!user) return null;

    return user.toJSON();
  }

  async set(options: Partial<User.Information>, username: string) {
    const user = await UserModel.findOne({ where: { username } });

    if (!user) return null;

    user.set(options);

    await this.sequelize.transaction(async (transaction) => await user.save({ transaction }));

    return user.toJSON();
  }

  /** Replace the password of a user who knows the current one. The model hashes it. */
  async changePassword(
    id: string,
    { currentPassword, newPassword }: User.ChangePasswordOptions,
    transaction: Transaction
  ) {
    const user = await UserModel.scope(UserModelScope.VERIFY).findByPk(id, { transaction });
    if (!user) throw new UnauthorizedException("You must log in to do this action!");

    // Not a 401: the client would renew its session and send the wrong password again.
    if (!(await bcrypt.compare(currentPassword, user.password)))
      throw new BadRequestException({ currentPassword: "The current password is wrong." });

    if (await bcrypt.compare(newPassword, user.password))
      throw new BadRequestException({
        newPassword: "The new password must be different from the current one.",
      });

    user.password = newPassword;
    await user.save({ transaction });
  }

  async delete(username: string): Promise<User.Information | null> {
    const user = await UserModel.findOne({ where: { username } });

    if (!user) return null;

    await this.sequelize.transaction(async (transaction) => await user.destroy({ transaction }));

    return user.toJSON();
  }

  /** The name to show to everyone: the one of the profile, or else the username. */
  async getDisplayName(id: string): Promise<string | undefined> {
    const user = await UserModel.findByPk(id, { attributes: ["username", "name"] });

    return user?.name?.trim() || user?.username;
  }

  /** The current identity of a user, for a new token. */
  async getIdentity(id: string): Promise<User.JwtPayload | null> {
    const user = await UserModel.findByPk(id, { attributes: ["id", "username", "role"] });

    return user ? (user.toJSON() as User.JwtPayload) : null;
  }
}
