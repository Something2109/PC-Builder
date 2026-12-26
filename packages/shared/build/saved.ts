import { z } from "zod";

import Part from "../part";
import { Primitive, isUUID } from "../interface";
import Build from "./index";

/** How many builds an account can keep. */
export const MAX_SAVED_BUILDS = 50;

/** How many parts a saved build can have. */
export const MAX_BUILD_PARTS = 100;

/** The ids of every part of a build, repeated for the parts chosen several times. */
export const partIds = (list: Build.List): string[] =>
  Object.values(list)
    .flat()
    .filter((id) => id !== undefined);

const PartsSchema = Build.Schema.strict()
  .refine((list) => partIds(list).every(isUUID), "The build has an invalid part.")
  .refine((list) => partIds(list).length > 0, "The build has no part.")
  .refine((list) => partIds(list).length <= MAX_BUILD_PARTS, "The build has too many parts.");

export const CreateSavedBuildSchema = z.object({
  name: Primitive.String.trim().min(1, "Enter a name.").max(100, "The name is too long."),
  parts: PartsSchema,
});

export type CreateSavedBuildDto = z.infer<typeof CreateSavedBuildSchema>;

export const UpdateSavedBuildSchema = CreateSavedBuildSchema.partial();

export type UpdateSavedBuildDto = z.infer<typeof UpdateSavedBuildSchema>;

/** A saved build, as its owner sees it in a list. */
export type SavedBuildSummary = {
  id: string;
  name: string;
  /** The secret part of the sharing link, or null when the build is private. */
  shareId: string | null;
  partCount: number;
  updatedAt: string;
};

export type BuildParts = {
  details: Build.Details<Part.Summary>;
  /** How many of the saved parts are not in the catalog any more. */
  missing: number;
};

export type SavedBuildDetail = SavedBuildSummary & BuildParts;

/** What anyone with the link sees: nothing about the owner. */
export type SharedBuild = Pick<SavedBuildSummary, "name" | "updatedAt"> & BuildParts;
