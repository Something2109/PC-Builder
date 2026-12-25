import { z } from "zod";

const AliasFields = z.object({
  product: z.string().min(1, "Product is required"),
  info: z.string(),
  attribute: z.string().min(1, "Attribute is required"),
  alias: z.string().min(1, "Alias is required"),
  source: z.enum(["seed", "learned", "manual"]),
  frequency: z.number().int(),
  confidence: z.number(),
});

export const CreateAliasSchema = AliasFields.extend({
  info: AliasFields.shape.info.default(""),
  source: AliasFields.shape.source.default("manual"),
  frequency: AliasFields.shape.frequency.default(1),
  confidence: AliasFields.shape.confidence.default(1.0),
});

export type CreateAliasDto = z.infer<typeof CreateAliasSchema>;

// Without defaults: `partial` keeps them, so a missing field would be reset.
export const UpdateAliasSchema = AliasFields.partial();

export type UpdateAliasDto = z.infer<typeof UpdateAliasSchema>;

export const BulkLearnSchema = z.object({
  rawRecords: z.array(z.record(z.string(), z.any())).min(1, "At least one raw record is required"),
  product: z.string().min(1, "Product is required"),
  minCount: z.number().int().positive().default(5),
});

export type BulkLearnDto = z.infer<typeof BulkLearnSchema>;

/** An alias as the API gives it. */
export type AliasRecord = z.infer<typeof AliasFields> & {
  id: number;
  createdAt: string;
  updatedAt: string;
};

/** A guess of the alias learner, as the API gives it. */
export type LearnerLogRecord = {
  id: number;
  product: string;
  info: string;
  attribute: string;
  raw_key: string;
  normalized_key: string;
  match_type: string;
  match_score: number;
  status: "auto" | "approved" | "rejected";
  createdAt: string;
  updatedAt: string;
};
