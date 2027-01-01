import type { Article, Content } from "@pc-builder/shared/article";

import { ArticleStatus } from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";
import { randomBytes } from "node:crypto";
import {
  AllowNull,
  Column,
  DataType,
  Default,
  Index,
  Model,
  PrimaryKey,
  Table,
} from "sequelize-typescript";

import { Tables } from "../interface";

@Table({ tableName: Tables.ARTICLE, modelName: Tables.ARTICLE })
export default class ArticleModel
  extends Model
  implements Omit<Article, "slug" | "cover" | "icon">
{
  /** 24 hexadecimal digits, as in MongoDB where the first articles were: their links have it. */
  @PrimaryKey
  @Default(() => randomBytes(12).toString("hex"))
  @Column(DataType.CHAR(24))
  declare id: string;

  /** Null for the oldest articles, until they are saved again. */
  @Index({ unique: true })
  @Column(DataType.STRING(512))
  declare slug: string | null;

  @AllowNull(false)
  @Default([])
  @Column(DataType.JSON)
  declare topic: string[];

  @AllowNull(false)
  @Default([])
  @Column(DataType.JSON)
  declare tag: string[];

  @AllowNull(false)
  @Default([])
  @Column({
    type: DataType.JSON,
    validate: {
      isKnown(parts: Products[]) {
        const unknown = parts.filter((part) => !Object.values(Products).includes(part));
        if (unknown.length > 0) throw new Error(`Unknown products: ${unknown.join(", ")}`);
      },
    },
  })
  declare part: Products[];

  @AllowNull(false)
  @Column(DataType.TEXT)
  declare title: string;

  @AllowNull(false)
  @Default("admin")
  @Column(DataType.STRING)
  declare author: string;

  @AllowNull(false)
  @Column(DataType.TEXT("medium"))
  declare standfirst: string;

  @Column(DataType.TEXT("medium"))
  declare cover: string | null;

  @Column(DataType.TEXT("medium"))
  declare icon: string | null;

  @AllowNull(false)
  @Default([])
  @Column(DataType.JSON)
  declare content: Content[];

  @Index
  @AllowNull(false)
  @Default(ArticleStatus.Draft)
  @Column(DataType.STRING(16))
  declare status: ArticleStatus;

  @AllowNull(false)
  @Default(0)
  @Column(DataType.INTEGER)
  declare views: number;

  @Column(DataType.DATE)
  declare publishedAt: Date | null;

  declare createdAt: Date;

  declare updatedAt: Date;
}
