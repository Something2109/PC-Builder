import { Column, DataType, ForeignKey, Model, PrimaryKey, Table } from "sequelize-typescript";

import { Tables } from "../interface";
import RetailProduct from "./SellerProduct.entity";

/** What a product of a shop cost from a moment on, until its next row. */
@Table({ modelName: Tables.RETAIL_PRICE, timestamps: false })
export default class RetailPrice extends Model {
  @PrimaryKey
  @ForeignKey(() => RetailProduct)
  @Column(DataType.STRING)
  declare link: string;

  @PrimaryKey
  @Column({ type: DataType.DATE, allowNull: false })
  declare recordedAt: Date;

  /** 0 when the shop shows no price. */
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare price: number;

  @Column({ type: DataType.BOOLEAN, allowNull: false })
  declare availability: boolean;
}
