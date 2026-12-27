import { Module } from "@nestjs/common";
import { SequelizeModule } from "@nestjs/sequelize";

import ArticleModel from "@/models/article/Article.entity";

import { ArticleController } from "./article.controller";
import { ArticleService } from "./services/article.service";

@Module({
  imports: [SequelizeModule.forFeature([ArticleModel])],
  controllers: [ArticleController],
  providers: [ArticleService],
})
export class ArticleModule {}
