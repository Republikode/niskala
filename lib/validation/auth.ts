// lib/validation/auth.ts
import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Format email tidak valid")
  .max(191, "Email maksimal 191 karakter");

const refreshTokenSchema = z
  .string()
  .min(1, "Refresh token wajib diisi")
  .max(4096, "Refresh token tidak valid");

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string()
      .min(1, "Password wajib diisi")
      .max(128, "Password maksimal 128 karakter"),
  })
  .strict();

export const refreshTokenBodySchema = z
  .object({
    refreshToken: refreshTokenSchema,
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenBodyInput = z.infer<typeof refreshTokenBodySchema>;
