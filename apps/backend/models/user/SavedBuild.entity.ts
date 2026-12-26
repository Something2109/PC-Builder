import Build from "@pc-builder/shared/build";
import { SampleUse } from "@pc-builder/shared/build/saved";
import {
  AllowNull,
  Column,
  DataType,
  Default,
  ForeignKey,
  Index,
  Model,
  PrimaryKey,
  Table,
} from "sequelize-typescript";

import { Tables } from "../interface";
import UserModel from "./User.entity";

/** A build kept in the account of a user. */
@Table({ tableName: Tables.SAVED_BUILD })
export default class SavedBuildModel extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @Index
  @AllowNull(false)
  @ForeignKey(() => UserModel)
  @Column(DataType.UUID)
  declare userId: string;

  @AllowNull(false)
  @Column(DataType.STRING(100))
  declare name: string;

  /** The ids of the parts only: their data is read from the catalog. */
  @AllowNull(false)
  @Column(DataType.JSON)
  declare parts: Build.List;

  /** The secret part of the sharing link, or null when the build is private. */
  @Index({ unique: true })
  @Column(DataType.CHAR(22))
  declare shareId: string | null;

  /** What the build is made for, when it is one of the sample builds. It then has a link. */
  @Column(DataType.STRING(16))
  declare sample: SampleUse | null;
}
