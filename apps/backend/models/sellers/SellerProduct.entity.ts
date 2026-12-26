import { Products } from "@pc-builder/shared/part";
import { MatchStatus, RetailProductType } from "@pc-builder/shared/retailer/Product";
import {
  BelongsTo,
  Column,
  DataType,
  Default,
  ForeignKey,
  Model,
  NotNull,
  PrimaryKey,
  Table,
} from "sequelize-typescript";

import { Tables } from "../interface";
import PartInformation from "../parts/PartInformation.entity";

@Table({ modelName: Tables.RETAIL_PRODUCT })
export default class RetailProduct extends Model implements RetailProductType {
  @PrimaryKey
  @Column(DataType.STRING)
  declare link: string;

  @Column(DataType.STRING)
  declare retailer: string;

  @NotNull
  @Column({ type: DataType.STRING, allowNull: false })
  declare name: string;

  @Default(0)
  @Column(DataType.INTEGER)
  declare price: number;

  @Column({ type: DataType.STRING, validate: { isUrl: true } })
  declare img?: string;

  @Default(false)
  @Column(DataType.BOOLEAN)
  declare availability: boolean;

  @Column(DataType.STRING)
  declare product: Products | null;

  @Default(MatchStatus.UNMATCHED)
  @Column({ type: DataType.STRING(16), allowNull: false })
  declare status: MatchStatus;

  @ForeignKey(() => PartInformation)
  @Column(DataType.UUID)
  declare partId: string | null;

  @BelongsTo(() => PartInformation, { onDelete: "SET NULL" })
  declare part?: PartInformation | null;
}
