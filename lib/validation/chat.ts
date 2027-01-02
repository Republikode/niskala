// lib/validation/chat.ts
import { z } from "zod";

const conversationIdSchema = z.string().min(1).max(191);
const userIdSchema = z.string().min(1).max(191);
const bodyUserIdSchema = z.string().trim().min(1).max(191);

export const chatPaginationQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const conversationIdParamsSchema = z
  .object({ conversationId: conversationIdSchema })
  .strict();

export const conversationMemberParamsSchema = z
  .object({
    conversationId: conversationIdSchema,
    userId: userIdSchema,
  })
  .strict();

export const createConversationSchema = z.union([
  z
    .object({
      type: z.literal("DIRECT"),
      userId: bodyUserIdSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal("DIRECT"),
      memberIds: z.array(bodyUserIdSchema).length(1),
    })
    .strict(),
  z
    .object({
      type: z.literal("GROUP"),
      name: z
        .string()
        .trim()
        .min(1, "Nama grup minimal 1 karakter")
        .max(100, "Nama grup maksimal 100 karakter"),
      description: z
        .string()
        .max(10000, "Deskripsi maksimal 10000 karakter")
        .nullable()
        .optional(),
      memberIds: z
        .array(bodyUserIdSchema)
        .min(1, "Grup memerlukan minimal satu anggota lain")
        .max(100, "Anggota grup maksimal 100")
        .refine((ids) => new Set(ids).size === ids.length, {
          message: "memberIds tidak boleh duplikat",
        }),
    })
    .strict(),
]);

export const addConversationMemberSchema = z
  .object({
    userId: bodyUserIdSchema,
  })
  .strict();

export const createMessageSchema = z
  .object({
    type: z.literal("TEXT").default("TEXT"),
    content: z
      .string()
      .trim()
      .min(1, "Pesan minimal 1 karakter")
      .max(10000, "Pesan maksimal 10000 karakter"),
  })
  .strict();

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type CreateMessageInput = z.infer<typeof createMessageSchema>;
