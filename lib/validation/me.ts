// lib/validation/me.ts
import { z } from "zod";

const nameSchema = z
  .string()
  .trim()
  .min(1, "Nama minimal 1 karakter")
  .max(100, "Nama maksimal 100 karakter");

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username minimal 3 karakter")
  .max(30, "Username maksimal 30 karakter")
  .regex(
    /^[a-z0-9_]+$/,
    "Username hanya boleh berisi huruf kecil, angka, dan underscore"
  );

export const updateProfileSchema = z
  .object({
    name: nameSchema.optional(),
    username: usernameSchema.optional(),
  })
  .strict()
  .refine((data) => data.name !== undefined || data.username !== undefined, {
    message: "Minimal satu field profil harus diisi",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Password saat ini wajib diisi")
      .max(128, "Password maksimal 128 karakter"),
    newPassword: z
      .string()
      .min(12, "Password baru minimal 12 karakter")
      .max(128, "Password baru maksimal 128 karakter"),
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "Password baru harus berbeda dari password saat ini",
    path: ["newPassword"],
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
