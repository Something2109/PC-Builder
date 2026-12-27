import { Module } from "@nestjs/common";
import { SequelizeModule } from "@nestjs/sequelize";
import { UserModule } from "src/user/user.module";

import ArticleModel from "@/models/article/Article.entity";

import { ArticleController } from "./article.controller";
import { ArticleService } from "./services/article.service";

@Module({
  imports: [SequelizeModule.forFeature([ArticleModel]), UserModule],
  controllers: [ArticleController],
  providers: [ArticleService],
})
export class ArticleModule {}
