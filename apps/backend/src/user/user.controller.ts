import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import * as API from "@pc-builder/shared/API";
import * as User from "@pc-builder/shared/user";
import { Roles } from "@pc-builder/shared/user";
import { Role } from "src/utils/role/role.decorator";
import { ZodValidationPipe } from "src/utils/utils.modules";

import { UsernameAuthorizationGuard } from "./user.guard";
import { UserFilterPipe } from "./user.pipe";
import { UserService } from "./user.service";

const SignUpValidator = new ZodValidationPipe(User.LogInOptions);
/** What users can change in their account: not their role. */
export const AccountUpdateSchema = User.Information.omit({ role: true })
  .extend({ name: User.DisplayName })
  .partial();
const AccountUpdateValidator = new ZodValidationPipe(AccountUpdateSchema);

@UseGuards(UsernameAuthorizationGuard)
@Controller("user")
export class UserController {
  constructor(private userService: UserService) {}

  @Role(Roles.ADMIN)
  @Get()
  async listUser(@Query(UserFilterPipe) options: API.PageOptions & User.FilterOptions) {
    const informations = await this.userService.list(options);

    return informations;
  }

  @Post()
  async createUser(@Body(SignUpValidator) payload: User.LogInOptions) {
    const user = await this.userService.create(payload);

    if (!user) throw new ConflictException(`Username ${payload.username} has been used`);

    return user;
  }

  @Role(...Object.values(Roles))
  @Get(":username")
  async getUser(@Param("username") username: string) {
    const information = await this.userService.get(username);

    if (!information)
      throw new NotFoundException(`Cannot find the user with the username: ${username}.`);

    return information;
  }

  @Role(...Object.values(Roles))
  @Post(":username")
  async setUser(
    @Param("username") username: string,
    @Body(AccountUpdateValidator) options: Partial<User.Information>
  ) {
    const information = await this.userService.set(options, username);

    if (!information)
      throw new NotFoundException(`Cannot find the user with the username: ${username}.`);

    return information;
  }

  @Role(...Object.values(Roles))
  @Delete(":username")
  async deleteUser(@Param("username") username: string) {
    const information = await this.userService.delete(username);

    if (!information)
      throw new NotFoundException(`Cannot find the user with the username: ${username}.`);

    return information;
  }
}
