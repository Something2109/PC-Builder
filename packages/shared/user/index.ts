import { z } from "zod";

import { Primitive } from "../interface";

export enum Roles {
  ADMIN = "admin",
  USER = "user",
  GUEST = "guest",
}

/** The roles allowed to write articles and upload pictures, and so to read the drafts. */
export const EditorRoles: Roles[] = [Roles.ADMIN, Roles.GUEST];

export const LogInOptions = z.object({
  username: Primitive.String.min(8),
  password: Primitive.String.min(8),
});

export type LogInOptions = z.infer<typeof LogInOptions>;

/** A new account. The accounts made before these limits can still sign in. */
export const SignUpOptions = z.object({
  username: Primitive.String.min(8, "Username must be at least 8 characters long.")
    .max(255, "Username must be at most 255 characters long.")
    .regex(/^\S*$/, "Username cannot have spaces."),
  password: Primitive.String.min(8, "Password must be at least 8 characters long.").refine(
    // bcrypt ignores the rest.
    (password) => new TextEncoder().encode(password).length <= 72,
    "Password is too long."
  ),
});

export type SignUpOptions = z.infer<typeof SignUpOptions>;

/** A new password follows the rules of a new account. The current one may be older than them. */
export const ChangePasswordOptions = z.object({
  currentPassword: Primitive.String.min(1, "Enter your current password."),
  newPassword: SignUpOptions.shape.password,
});

export type ChangePasswordOptions = z.infer<typeof ChangePasswordOptions>;

/** The name to show to everyone, instead of the username. An empty one takes it away. */
export const DisplayName = z
  .string()
  .trim()
  .max(100, "The name is too long.")
  .transform((name) => name || null)
  .nullable();

export const Information = z.object({
  name: Primitive.String.nullable(),
  email: Primitive.String.email().nullable(),
  role: z.nativeEnum(Roles),
});

export type Information = z.infer<typeof Information>;

export const Schema = z
  .object({ id: Primitive.String.uuid() })
  .extend(LogInOptions.shape)
  .extend(Information.shape);

export type Type = z.infer<typeof Schema>;

export const Summary = Schema.pick({
  id: true,
  username: true,
  name: true,
  role: true,
});

export type Summary = z.infer<typeof Summary>;

export const Detail = Schema.omit({ password: true });

export type Detail = z.infer<typeof Detail>;

export const FilterOptions = z.object({ role: z.array(z.nativeEnum(Roles)) }).partial();

export type FilterOptions = z.infer<typeof FilterOptions>;

export const JwtPayload = Schema.pick({
  id: true,
  username: true,
  role: true,
});

export type JwtPayload = z.infer<typeof JwtPayload>;
