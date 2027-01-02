// lib/validation/file.ts
import { z } from "zod";

export const fileIdParamsSchema = z
  .object({
    fileId: z.string().trim().min(1).max(191),
  })
  .strict();

export const filesQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    projectId: z.string().trim().min(1).max(191).optional(),
  })
  .strict();

export const uploadFieldsSchema = z
  .object({
    projectId: z.string().trim().min(1).max(191).optional(),
    visibility: z.enum(["PRIVATE", "PROJECT"]).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.visibility === "PROJECT" && !value.projectId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["projectId"],
        message: "projectId wajib diisi untuk visibility PROJECT",
      });
    }
  });

export type UploadFields = z.infer<typeof uploadFieldsSchema>;
