import {
  Column,
  DataType,
  BelongsTo,
  HasMany,
  ForeignKey,
  Model,
  PrimaryKey,
  AutoIncrement,
  Table,
  Scopes,
} from "sequelize-typescript";

import { ModelScopes } from "@/models/interface";

import BrandModel from "./Brand.entity";
import PartInformation from "./PartInformation.entity";

@Scopes(() => ({
  [ModelScopes.DETAIL]: {},
}))
@Table({
  modelName: "series",
  tableName: "series",
  timestamps: false,
  indexes: [{ name: "series_brand_name_idx", unique: true, fields: ["brand_id", "name"] }],
})
export default class SeriesModel extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare name: string;

  @ForeignKey(() => BrandModel)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: "brand_id",
  })
  declare brandId: number;

  @BelongsTo(() => BrandModel)
  declare brand: BrandModel;

  @HasMany(() => PartInformation)
  declare parts: PartInformation[];
}
