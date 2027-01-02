// lib/validation/notification.ts
import { z } from "zod";

export const notificationIdParamsSchema = z
  .object({ notificationId: z.string().trim().min(1).max(191) })
  .strict();

export const notificationsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    isRead: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
  })
  .strict();

export const emptyNotificationBodySchema = z.object({}).strict();
