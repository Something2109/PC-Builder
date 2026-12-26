import { Module } from "@nestjs/common";
import { SequelizeModule } from "@nestjs/sequelize";
import { BuildModule } from "src/build/build.module";

import SavedBuildModel from "@/models/user/SavedBuild.entity";

import { SavedBuildController } from "./saved-build.controller";
import { SavedBuildService } from "./saved-build.service";

@Module({
  imports: [BuildModule, SequelizeModule.forFeature([SavedBuildModel])],
  controllers: [SavedBuildController],
  providers: [SavedBuildService],
})
export class SavedBuildModule {}
