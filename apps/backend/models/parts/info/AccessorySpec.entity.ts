import { Infos } from "@pc-builder/shared/part";
import * as AccessorySpec from "@pc-builder/shared/part/info/AccessorySpec";
import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  PrimaryKey,
  Scopes,
  Table,
} from "sequelize-typescript";

import { PartInformation } from "..";
import { ModelScopes, PartDefaultScope, defaultFilter } from "../../interface";

@Scopes(() => ({
  [ModelScopes.SUMMARY]: (attributes?: string[]) => ({
    attributes: attributes?.length ? ["id", ...attributes] : [],
  }),
  [ModelScopes.FILTER]: (options?: Record<string, string[] | number[]>) => ({
    where: defaultFilter(options),
  }),
  [ModelScopes.DETAIL]: PartDefaultScope,
}))
@Table({
  modelName: Infos.ACCESSORY_SPEC,
  indexes: [
    {
      name: "accessory_spec_type_idx",
      fields: ["type"],
    },
  ],
})
export default class AccessorySpecModel extends Model implements AccessorySpec.Model {
  @PrimaryKey
  @ForeignKey(() => PartInformation)
  @Column(DataType.UUID)
  declare id: string;

  @BelongsTo(() => PartInformation)
  declare part: PartInformation;

  @Column({
    type: DataType.STRING,
    validate: { isIn: [AccessorySpec.Type.options] },
  })
  declare type: AccessorySpec.Type | null;

  @Column(DataType.STRING)
  declare interface: string | null;

  @Column(DataType.STRING)
  declare controller: string | null;
}
