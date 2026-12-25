import {
  AllowNull,
  Column,
  DataType,
  ForeignKey,
  Index,
  Model,
  PrimaryKey,
  Table,
} from "sequelize-typescript";

import { Tables } from "../interface";
import UserModel from "./User.entity";

/**
 * A signed in device. Its refresh token changes on every refresh, and only the
 * SHA-256 hashes of the current and the previous one are stored.
 */
@Table({ tableName: Tables.USER_SESSION })
export default class UserSessionModel extends Model {
  @PrimaryKey
  @Column(DataType.UUID)
  declare id: string;

  @Index
  @AllowNull(false)
  @ForeignKey(() => UserModel)
  @Column(DataType.UUID)
  declare userId: string;

  @AllowNull(false)
  @Column(DataType.CHAR(64))
  declare tokenHash: string;

  @Column(DataType.CHAR(64))
  declare previousTokenHash: string | null;

  /** When the previous token was replaced. */
  @Column(DataType.DATE)
  declare rotatedAt: Date | null;

  @AllowNull(false)
  @Column(DataType.DATE)
  declare expiresAt: Date;
}
