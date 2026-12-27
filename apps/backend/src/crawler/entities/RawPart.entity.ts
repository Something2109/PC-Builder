import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Products } from "@pc-builder/shared/part";

/**
 * A part as the website of its brand describes it, before any mapping. It stays until the page is
 * crawled again, so that a corrected mapper does not need another crawl.
 */
@Schema({ collection: "raw_parts", timestamps: true })
export class RawPartClass {
  @Prop({ type: String, required: true })
  declare scraper: string;

  @Prop({ type: String, enum: Object.values(Products), required: true })
  declare product: Products;

  /** Not unique: some pages describe several versions of a product. Null when it is not known. */
  @Prop({ type: String, default: null })
  declare url: string | null;

  /** Of the record, which tells the versions of a page apart. */
  @Prop({ type: String, required: true })
  declare hash: string;

  /** JSON, as the names of the specifications have dots and dollars. */
  @Prop({ type: String, required: true })
  declare record: string;

  /** The last crawl which found it. */
  @Prop({ type: String, required: true })
  declare sessionId: string;

  declare createdAt: Date;
  declare updatedAt: Date;
}

export const RawPartSchema = SchemaFactory.createForClass(RawPartClass);

RawPartSchema.index({ scraper: 1, product: 1, url: 1, hash: 1 }, { unique: true });
