// lib/validation/task.ts
import { z } from "zod";

export const taskStatusSchema = z.enum([
  "TODO",
  "IN_PROGRESS",
  "REVIEW",
  "DONE",
  "BLOCKED",
]);

export const taskPrioritySchema = z.enum([
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
]);

const isoDateSchema = z
  .string()
  .trim()
  .datetime({ offset: true })
  .transform((value) => new Date(value));

const assigneeIdSchema = z
  .string()
  .trim()
  .min(1, "assigneeId tidak valid")
  .max(191, "assigneeId maksimal 191 karakter")
  .nullable();

const titleSchema = z
  .string()
  .trim()
  .min(1, "Judul minimal 1 karakter")
  .max(200, "Judul maksimal 200 karakter");

const descriptionSchema = z
  .string()
  .max(10000, "Deskripsi maksimal 10000 karakter")
  .nullable();

const positionSchema = z.number().finite();

export const taskIdParamsSchema = z
  .object({ taskId: z.string().min(1).max(191) })
  .strict();

export const projectTaskParamsSchema = z
  .object({
    projectId: z.string().min(1).max(191),
    taskId: z.string().min(1).max(191),
  })
  .strict();

export const projectTasksQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assigneeId: z.string().trim().min(1).max(191).optional(),
    search: z.string().trim().max(200).optional(),
    sortBy: z
      .enum(["createdAt", "updatedAt", "dueDate", "title", "position"])
      .default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

export const commentsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const createTaskSchema = z
  .object({
    title: titleSchema,
    description: descriptionSchema.optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assigneeId: assigneeIdSchema.optional(),
    dueDate: isoDateSchema.nullable().optional(),
    position: positionSchema.optional(),
  })
  .strict();

export const updateTaskSchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assigneeId: assigneeIdSchema.optional(),
    dueDate: isoDateSchema.nullable().optional(),
    position: positionSchema.optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, {
    message: "Minimal satu field harus diisi",
  });

export const createCommentSchema = z
  .object({
    content: z
      .string()
      .trim()
      .min(1, "Komentar minimal 1 karakter")
      .max(10000, "Komentar maksimal 10000 karakter"),
  })
  .strict();

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
