import { Module } from "@nestjs/common";
import { SequelizeModule } from "@nestjs/sequelize";
import { UserModule } from "src/user/user.module";

import UserSessionModel from "@/models/user/UserSession.entity";

import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { SessionService } from "./session.service";

@Module({
  imports: [UserModule, SequelizeModule.forFeature([UserSessionModel])],
  providers: [AuthService, SessionService],
  controllers: [AuthController],
})
export class AuthModule {}
